CREATE TABLE `knowledge_chunks` (
	`id` varchar(36) NOT NULL,
	`title` varchar(220) NOT NULL,
	`content` text NOT NULL,
	`language` enum('English','Hindi','Gujarati') NOT NULL,
	`sourceLabel` varchar(220) NOT NULL,
	`sourceUrl` varchar(500),
	`isActive` int NOT NULL DEFAULT 1,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `knowledge_chunks_id` PRIMARY KEY(`id`)
);
