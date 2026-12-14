ALTER TABLE `ticket_events` RENAME TO `old_ticket_events`;
--> statement-breakpoint
ALTER TABLE `tickets` RENAME TO `old_tickets`;
--> statement-breakpoint
ALTER TABLE `routines` RENAME TO `old_routines`;
--> statement-breakpoint
ALTER TABLE `areas` RENAME TO `old_areas`;
--> statement-breakpoint
CREATE TABLE `areas` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL UNIQUE,
	`options` text NOT NULL
);
--> statement-breakpoint
INSERT INTO areas(id,name,options) SELECT name,name,'{}' FROM old_areas;
--> statement-breakpoint
CREATE TABLE `routines` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`area` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`next` text NOT NULL,
	`goal` text NOT NULL,
	`why` text NOT NULL,
	`link` text NOT NULL,
	`order` integer NOT NULL,
	`days` text NOT NULL,
	`enabled` integer NOT NULL,
	CONSTRAINT `fk_routines_area_areas_id_fk` FOREIGN KEY (`area`) REFERENCES `areas`(`id`)
);
--> statement-breakpoint
INSERT INTO `routines`(`id`, `title`, `area`, `date`, `time`, `next`, `goal`, `why`, `link`, `order`, `days`, `enabled`) SELECT `id`, `title`, `area`, `date`, `time`, `next`, `goal`, `why`, `link`, `order`, `days`, `enabled` FROM `old_routines`;
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL,
	`area` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`next` text NOT NULL,
	`goal` text NOT NULL,
	`why` text NOT NULL,
	`link` text NOT NULL,
	`order` integer NOT NULL,
	`routineId` integer,
	`original` text NOT NULL,
	`status` text NOT NULL,
	`version` integer NOT NULL,
	`resume` text NOT NULL,
	`origin` text NOT NULL,
	`unplanned` integer,
	CONSTRAINT `fk_tickets_area_areas_id_fk` FOREIGN KEY (`area`) REFERENCES `areas`(`id`),
	CONSTRAINT `fk_tickets_routineId_routines_id_fk` FOREIGN KEY (`routineId`) REFERENCES `routines`(`id`),
	CONSTRAINT "status_allowed" CHECK("status" in ('Planned','In progress','Paused','Blocked','Done','Partial','Skipped','Cancelled')),
	CONSTRAINT "origin_allowed" CHECK("origin" in ('manual','inbox','import','routine','unknown'))
);
--> statement-breakpoint
INSERT INTO `tickets`(`id`, `title`, `area`, `date`, `time`, `next`, `goal`, `why`, `link`, `order`, `routineId`, `original`, `status`, `version`, `resume`, `origin`, `unplanned`) SELECT `id`, `title`, `area`, `date`, `time`, `next`, `goal`, `why`, `link`, `order`, `routineId`, `original`, `status`, `version`, `resume`, `origin`, `unplanned` FROM `old_tickets`;
--> statement-breakpoint
CREATE TABLE `ticket_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`ticketId` integer NOT NULL,
	`at` text NOT NULL,
	`action` text NOT NULL,
	`previousStatus` text,
	`newStatus` text NOT NULL,
	`reason` text,
	`skipReason` text,
	`smallStep` text,
	`switchReason` text,
	`interruptedBy` integer,
	`resolution` text,
	`note` text,
	`evidence` text,
	`question` text,
	`unit` text,
	`units` real,
	`resume` text,
	`smallStepNote` text,
	`switchNote` text,
	`activeId` integer,
	`version` integer,
	`plan` text,
	CONSTRAINT `fk_ticket_events_ticketId_tickets_id_fk` FOREIGN KEY (`ticketId`) REFERENCES `tickets`(`id`),
	CONSTRAINT `fk_ticket_events_interruptedBy_tickets_id_fk` FOREIGN KEY (`interruptedBy`) REFERENCES `tickets`(`id`),
	CONSTRAINT "action_allowed" CHECK("action" in ('created','unblock','start','pause','block','done','partial','skip','cancel','reopen','comment','edit','checkpoint')),
	CONSTRAINT "previousStatus_allowed" CHECK("previousStatus" in ('Planned','In progress','Paused','Blocked','Done','Partial','Skipped','Cancelled')),
	CONSTRAINT "newStatus_allowed" CHECK("newStatus" in ('Planned','In progress','Paused','Blocked','Done','Partial','Skipped','Cancelled')),
	CONSTRAINT "smallStep_allowed" CHECK("smallStep" in ('Yes','No','I couldn’t'))
);
--> statement-breakpoint
INSERT INTO `ticket_events`(`id`, `ticketId`, `at`, `action`, `previousStatus`, `newStatus`, `reason`, `skipReason`, `smallStep`, `switchReason`, `interruptedBy`, `resolution`, `note`, `evidence`, `unit`, `units`, `resume`, `smallStepNote`, `switchNote`, `activeId`, `version`, `plan`) SELECT `id`, `ticketId`, `at`, `action`, `previousStatus`, `newStatus`, `reason`, `skipReason`, `smallStep`, `switchReason`, `interruptedBy`, `resolution`, `note`, `evidence`, `unit`, `units`, `resume`, `smallStepNote`, `switchNote`, `activeId`, `version`, `plan` FROM `old_ticket_events`;
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`text` text NOT NULL,
	`areaId` text,
	CONSTRAINT `fk_questions_areaId_areas_id_fk` FOREIGN KEY (`areaId`) REFERENCES `areas`(`id`)
);
--> statement-breakpoint
CREATE TABLE `reasons` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`kind` text NOT NULL,
	`text` text NOT NULL,
	`archived` integer NOT NULL
);
--> statement-breakpoint
DROP TABLE old_ticket_events;
--> statement-breakpoint
DROP TABLE old_tickets;
--> statement-breakpoint
DROP TABLE old_routines;
--> statement-breakpoint
DROP TABLE old_areas;
--> statement-breakpoint
CREATE INDEX `timeline` ON `ticket_events` (`ticketId`,`id`);
--> statement-breakpoint
CREATE INDEX `action_date` ON `ticket_events` (`action`,`at`);
--> statement-breakpoint
CREATE UNIQUE INDEX `occurrence` ON `tickets` (`routineId`,`date`);
--> statement-breakpoint
CREATE INDEX `schedule` ON `tickets` (`date`,`area`);
--> statement-breakpoint
CREATE INDEX `original_date` ON `tickets` (`original`);
--> statement-breakpoint
CREATE UNIQUE INDEX `reason_label` ON `reasons` (`kind`,`text`);
