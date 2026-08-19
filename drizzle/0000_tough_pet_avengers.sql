CREATE TABLE `hdb_transactions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`senderAddress` varchar(128),
	`receiverAddress` varchar(128) NOT NULL,
	`amount` decimal(24,0) NOT NULL,
	`type` enum('mint','transfer') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `hdb_transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `hdb_wallets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`address` varchar(128) NOT NULL,
	`publicKey` varchar(128) NOT NULL,
	`privateKeyCiphertext` varchar(512) NOT NULL,
	`balance` decimal(24,0) NOT NULL DEFAULT '0',
	`hasMinted` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `hdb_wallets_id` PRIMARY KEY(`id`),
	CONSTRAINT `hdb_wallets_address_unique` UNIQUE(`address`),
	CONSTRAINT `hdb_wallets_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
ALTER TABLE `hdb_wallets` ADD CONSTRAINT `hdb_wallets_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `hdb_transactions_receiver_idx` ON `hdb_transactions` (`receiverAddress`);--> statement-breakpoint
CREATE INDEX `hdb_transactions_sender_idx` ON `hdb_transactions` (`senderAddress`);