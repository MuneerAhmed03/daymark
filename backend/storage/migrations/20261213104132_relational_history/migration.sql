CREATE TABLE `areas` (
	`name` text PRIMARY KEY
);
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
	CONSTRAINT "reason_allowed" CHECK("reason" in ('Unclear next step','Too large','Missing resources','Waiting on someone','Interrupted','Low energy','Schedule conflict','Hard to start','Other')),
	CONSTRAINT "skipReason_allowed" CHECK("skipReason" in ('Unplanned work came up','Earlier work ran over','Low energy or unwell','I chose a different priority','I wasn’t sure how to start','Something I needed was unavailable','Other')),
	CONSTRAINT "smallStep_allowed" CHECK("smallStep" in ('Yes','No','I couldn’t')),
	CONSTRAINT "switchReason_allowed" CHECK("switchReason" in ('Urgent interruption','Changed priority','Distraction','Planned switch','Other'))
);
--> statement-breakpoint
CREATE TABLE `meta` (
	`key` text PRIMARY KEY,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `requests` (
	`key` text PRIMARY KEY,
	`hash` text,
	`response` text
);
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
	CONSTRAINT `fk_routines_area_areas_name_fk` FOREIGN KEY (`area`) REFERENCES `areas`(`name`)
);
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
	CONSTRAINT `fk_tickets_area_areas_name_fk` FOREIGN KEY (`area`) REFERENCES `areas`(`name`),
	CONSTRAINT `fk_tickets_routineId_routines_id_fk` FOREIGN KEY (`routineId`) REFERENCES `routines`(`id`),
	CONSTRAINT "status_allowed" CHECK("status" in ('Planned','In progress','Paused','Blocked','Done','Partial','Skipped','Cancelled')),
	CONSTRAINT "origin_allowed" CHECK("origin" in ('manual','inbox','import','routine','unknown'))
);
--> statement-breakpoint
CREATE INDEX `timeline` ON `ticket_events` (`ticketId`,`id`);--> statement-breakpoint
CREATE INDEX `action_date` ON `ticket_events` (`action`,`at`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_active` ON `tickets` (`status`) WHERE "tickets"."status" = 'In progress';--> statement-breakpoint
CREATE UNIQUE INDEX `occurrence` ON `tickets` (`routineId`,`date`);--> statement-breakpoint
CREATE INDEX `schedule` ON `tickets` (`date`,`area`);--> statement-breakpoint
CREATE INDEX `original_date` ON `tickets` (`original`);