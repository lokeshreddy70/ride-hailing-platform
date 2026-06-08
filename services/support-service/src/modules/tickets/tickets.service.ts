import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { RedisService } from '../../redis/redis.service';

interface CreateTicketDto {
  category: string;
  subject: string;
  description: string;
  rideId?: string;
  selfDriveId?: string;
  paymentId?: string;
  attachments?: string[];
}

@Injectable()
export class TicketsService {
  private readonly SLA_HOURS: Record<string, number> = {
    emergency: 1,
    critical: 4,
    high: 8,
    medium: 24,
    low: 72,
  };

  constructor(
    private readonly db: DatabaseService,
    private readonly kafka: KafkaProducerService,
    private readonly redis: RedisService,
  ) {}

  async createTicket(userId: string, dto: CreateTicketDto): Promise<any> {
    const priority = this.determinePriority(dto.category, dto.subject);
    const slaHours = this.SLA_HOURS[priority];
    const slaDueAt = new Date(Date.now() + slaHours * 3600000);

    const ticketId = uuidv4();

    const ticket = await this.db.query<any>(
      `INSERT INTO support_tickets (
        id, user_id, category, priority, status, subject, description,
        ride_id, self_drive_id, payment_id, attachments, sla_due_at
      ) VALUES ($1, $2, $3, $4, 'open', $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        ticketId, userId, dto.category, priority, dto.subject, dto.description,
        dto.rideId ?? null, dto.selfDriveId ?? null, dto.paymentId ?? null,
        JSON.stringify(dto.attachments ?? []), slaDueAt,
      ],
    );

    await this.assignToAgent(ticketId, priority, dto.category);

    await this.kafka.emit('support.ticket_created', {
      ticketId,
      userId,
      category: dto.category,
      priority,
      subject: dto.subject,
      timestamp: new Date().toISOString(),
    });

    return ticket.rows[0];
  }

  async addMessage(ticketId: string, senderId: string, senderRole: string, message: string, attachments?: string[], isInternal?: boolean): Promise<any> {
    const ticket = await this.db.query<any>('SELECT * FROM support_tickets WHERE id = $1', [ticketId]);
    if (!ticket.rows[0]) throw new NotFoundException('Ticket not found');

    const t = ticket.rows[0];

    if (senderRole === 'customer' && t.user_id !== senderId) {
      throw new ForbiddenException('Not authorized to message this ticket');
    }

    if (['closed', 'resolved'].includes(t.status) && senderRole === 'customer') {
      throw new BadRequestException('Ticket is closed. Please create a new ticket.');
    }

    const msg = await this.db.query<any>(
      `INSERT INTO ticket_messages (id, ticket_id, sender_id, sender_role, message, attachments, is_internal)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [uuidv4(), ticketId, senderId, senderRole, message, JSON.stringify(attachments ?? []), isInternal ?? false],
    );

    const updates: any = { updated_at: 'NOW()' };
    if (senderRole === 'customer' && t.status === 'waiting_user') {
      updates.status = 'in_progress';
    } else if (['support_agent', 'admin'].includes(senderRole) && t.status === 'open') {
      updates.status = 'waiting_user';
      if (!t.first_response_at) updates.first_response_at = 'NOW()';
    }

    if (Object.keys(updates).length > 1) {
      const setClauses = Object.entries(updates)
        .map(([k, v]) => `${k} = ${v === 'NOW()' ? 'NOW()' : `'${v}'`}`)
        .join(', ');
      await this.db.query(`UPDATE support_tickets SET ${setClauses} WHERE id = $1`, [ticketId]);
    }

    await this.kafka.emit('support.message_added', {
      ticketId,
      senderId,
      senderRole,
      isInternal: isInternal ?? false,
      timestamp: new Date().toISOString(),
    });

    return msg.rows[0];
  }

  async resolveTicket(ticketId: string, agentId: string, resolutionNotes: string): Promise<void> {
    const ticket = await this.db.query<any>('SELECT * FROM support_tickets WHERE id = $1', [ticketId]);
    if (!ticket.rows[0]) throw new NotFoundException('Ticket not found');

    await this.db.query(
      `UPDATE support_tickets SET
        status = 'resolved',
        resolved_at = NOW(),
        resolution_notes = $1,
        assigned_to = $2
       WHERE id = $3`,
      [resolutionNotes, agentId, ticketId],
    );

    await this.kafka.emit('support.ticket_resolved', {
      ticketId,
      agentId,
      userId: ticket.rows[0].user_id,
      timestamp: new Date().toISOString(),
    });
  }

  async getUserTickets(userId: string, page: number, limit: number, status?: string): Promise<any> {
    const offset = (page - 1) * limit;
    const statusFilter = status ? `AND t.status = $4` : '';
    const params: any[] = [userId, limit, offset];
    if (status) params.push(status);

    const [tickets, count] = await Promise.all([
      this.db.query(
        `SELECT t.*,
          (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.id AND tm.is_internal = false) as message_count,
          (SELECT created_at FROM ticket_messages tm WHERE tm.ticket_id = t.id AND tm.is_internal = false ORDER BY created_at DESC LIMIT 1) as last_message_at
         FROM support_tickets t
         WHERE t.user_id = $1 ${statusFilter}
         ORDER BY t.created_at DESC LIMIT $2 OFFSET $3`,
        params,
      ),
      this.db.query(`SELECT COUNT(*) FROM support_tickets WHERE user_id = $1 ${statusFilter}`, status ? [userId, status] : [userId]),
    ]);

    return { tickets: tickets.rows, total: parseInt(count.rows[0].count), page };
  }

  async getTicketWithMessages(ticketId: string, userId: string, role: string): Promise<any> {
    const ticket = await this.db.query<any>('SELECT * FROM support_tickets WHERE id = $1', [ticketId]);
    if (!ticket.rows[0]) throw new NotFoundException('Ticket not found');

    if (role === 'customer' && ticket.rows[0].user_id !== userId) throw new ForbiddenException();

    const messages = await this.db.query(
      `SELECT tm.*, u.first_name, u.last_name, u.avatar_url, u.role as user_role
       FROM ticket_messages tm
       JOIN users u ON u.id = tm.sender_id
       WHERE tm.ticket_id = $1 ${role === 'customer' ? 'AND tm.is_internal = false' : ''}
       ORDER BY tm.created_at ASC`,
      [ticketId],
    );

    return { ticket: ticket.rows[0], messages: messages.rows };
  }

  async submitCsat(ticketId: string, userId: string, score: number): Promise<void> {
    if (score < 1 || score > 5) throw new BadRequestException('Score must be 1-5');

    await this.db.query(
      `UPDATE support_tickets SET
        satisfaction_score = $1,
        csat_submitted_at = NOW(),
        status = 'closed'
       WHERE id = $2 AND user_id = $3`,
      [score, ticketId, userId],
    );

    await this.kafka.emit('support.csat_submitted', { ticketId, userId, score, timestamp: new Date().toISOString() });
  }

  private determinePriority(category: string, subject: string): string {
    const subjectLower = subject.toLowerCase();
    if (['safety', 'accident', 'harassment', 'emergency'].some((k) => subjectLower.includes(k))) return 'critical';
    if (category === 'safety') return 'critical';
    if (category === 'payment' && subjectLower.includes('fraud')) return 'high';
    if (['payment', 'kyc'].includes(category)) return 'high';
    if (category === 'account') return 'medium';
    return 'low';
  }

  private async assignToAgent(ticketId: string, priority: string, category: string): Promise<void> {
    const agent = await this.db.query<{ id: string }>(
      `SELECT u.id FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE r.name = 'support_agent'
         AND u.status = 'active'
       ORDER BY (
         SELECT COUNT(*) FROM support_tickets st
         WHERE st.assigned_to = u.id AND st.status NOT IN ('resolved', 'closed')
       ) ASC
       LIMIT 1`,
    );

    if (agent.rows[0]) {
      await this.db.query('UPDATE support_tickets SET assigned_to = $1 WHERE id = $2', [agent.rows[0].id, ticketId]);
    }
  }
}
