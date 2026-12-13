ALTER TABLE `routines` DROP COLUMN `order`;--> statement-breakpoint
ALTER TABLE `tickets` DROP COLUMN `order`;
--> statement-breakpoint
UPDATE areas SET options = json_remove(options, '$.sortOrder') WHERE json_type(options, '$.sortOrder') IS NOT NULL;
