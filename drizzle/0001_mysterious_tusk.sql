CREATE TABLE `hdb_chain_state` (
	`id` int NOT NULL,
	`totalSupply` decimal(24,0) NOT NULL,
	`remainingSupply` decimal(24,0) NOT NULL,
	`usersCount` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hdb_chain_state_id` PRIMARY KEY(`id`)
);
