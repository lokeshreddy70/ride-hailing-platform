import 'package:bloc/bloc.dart';
import 'package:equatable/equatable.dart';

class NotificationItem extends Equatable {
  final String id;
  final String title;
  final String body;
  final DateTime createdAt;

  const NotificationItem({required this.id, required this.title, required this.body, required this.createdAt});

  @override
  List<Object?> get props => [id, title, body, createdAt];
}

abstract class NotificationEvent extends Equatable {
  const NotificationEvent();

  @override
  List<Object?> get props => [];
}

class NotificationInitializeEvent extends NotificationEvent {}

class NotificationReadEvent extends NotificationEvent {
  final String notificationId;

  const NotificationReadEvent(this.notificationId);

  @override
  List<Object?> get props => [notificationId];
}

abstract class NotificationState extends Equatable {
  const NotificationState();

  @override
  List<Object?> get props => [];
}

class NotificationInitial extends NotificationState {}

class NotificationLoaded extends NotificationState {
  final List<NotificationItem> notifications;

  const NotificationLoaded(this.notifications);

  @override
  List<Object?> get props => [notifications];
}

class NotificationBloc extends Bloc<NotificationEvent, NotificationState> {
  NotificationBloc() : super(NotificationInitial()) {
    on<NotificationInitializeEvent>((event, emit) {
      emit(NotificationLoaded([
        const NotificationItem(
          id: '1',
          title: 'Ride confirmed',
          body: 'Your next ride is ready with automatic driver assignment.',
          createdAt: DateTime.now().subtract(Duration(minutes: 12)),
        ),
        const NotificationItem(
          id: '2',
          title: 'Safety update',
          body: 'AI safety shield is active and monitoring your trip in real-time.',
          createdAt: DateTime.now().subtract(Duration(hours: 2)),
        ),
      ]));
    });

    on<NotificationReadEvent>((event, emit) {
      if (state is NotificationLoaded current) {
        emit(NotificationLoaded(current.notifications.where((n) => n.id != event.notificationId).toList()));
      }
    });
  }
}
