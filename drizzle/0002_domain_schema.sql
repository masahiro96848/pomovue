CREATE TABLE `fcm_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token` text NOT NULL,
	`user_agent` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_fcm_tokens_user_token` ON `fcm_tokens` (`user_id`,`token`);--> statement-breakpoint
CREATE INDEX `idx_fcm_tokens_user_id` ON `fcm_tokens` (`user_id`);--> statement-breakpoint
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`color` text,
	`status` text DEFAULT 'active' NOT NULL,
	`start_date` text,
	`end_date` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_goals_user_id` ON `goals` (`user_id`);--> statement-breakpoint
CREATE TABLE `pomodoro_schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`task_id` text NOT NULL,
	`notify_at` integer NOT NULL,
	`session_start` integer NOT NULL,
	`notified` integer DEFAULT false NOT NULL,
	`fcm_token_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`fcm_token_id`) REFERENCES `fcm_tokens`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_pomodoro_schedules_notified_notify_at` ON `pomodoro_schedules` (`notified`,`notify_at`);--> statement-breakpoint
CREATE INDEX `idx_pomodoro_schedules_user_id` ON `pomodoro_schedules` (`user_id`);--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`goal_id` text,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'todo' NOT NULL,
	`priority` text,
	`scheduled_date` text,
	`scheduled_start_time` integer,
	`scheduled_end_time` integer,
	`estimated_pomodoros` integer,
	`added_to_today_at` integer,
	`completed_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`goal_id`) REFERENCES `goals`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_tasks_user_id` ON `tasks` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_tasks_goal_id` ON `tasks` (`goal_id`);--> statement-breakpoint
CREATE INDEX `idx_tasks_user_added_to_today` ON `tasks` (`user_id`,`added_to_today_at`);--> statement-breakpoint
CREATE INDEX `idx_tasks_user_completed` ON `tasks` (`user_id`,`completed_at`);--> statement-breakpoint
CREATE INDEX `idx_tasks_user_scheduled_date` ON `tasks` (`user_id`,`scheduled_date`);--> statement-breakpoint
CREATE INDEX `idx_tasks_user_scheduled_date_start` ON `tasks` (`user_id`,`scheduled_date`,`scheduled_start_time`);--> statement-breakpoint
CREATE TABLE `time_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`task_id` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`focus_level` text,
	`session_type` text NOT NULL,
	`completed` integer DEFAULT true NOT NULL,
	`interruption_reason` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_time_entry_session` ON `time_entries` (`user_id`,`task_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `idx_time_entries_task_id` ON `time_entries` (`task_id`);--> statement-breakpoint
CREATE INDEX `idx_time_entries_user_started` ON `time_entries` (`user_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `idx_time_entries_user_completed` ON `time_entries` (`user_id`,`completed`);--> statement-breakpoint
CREATE TABLE `weekly_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`week_start_date` text NOT NULL,
	`completed_task_count` integer DEFAULT 0 NOT NULL,
	`next_action` text,
	`memo` text,
	`goal_snapshot` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_weekly_reviews_user_week` ON `weekly_reviews` (`user_id`,`week_start_date`);--> statement-breakpoint
CREATE INDEX `idx_weekly_reviews_user_id` ON `weekly_reviews` (`user_id`);--> statement-breakpoint
ALTER TABLE `user` ADD `timezone` text DEFAULT 'Asia/Tokyo' NOT NULL;--> statement-breakpoint
ALTER TABLE `user` ADD `weekly_pomodoro_goal` integer;--> statement-breakpoint
ALTER TABLE `user` ADD `usage_purpose` text;--> statement-breakpoint
ALTER TABLE `user` ADD `onboarded_at` integer;--> statement-breakpoint
ALTER TABLE `user` ADD `deleted_at` integer;