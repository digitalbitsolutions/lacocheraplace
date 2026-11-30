CREATE TABLE `ProviderCustomerAuthorization` (
    `id` VARCHAR(191) NOT NULL,
    `applicationHandle` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ProviderCustomerAuthorization_applicationHandle_key`(`applicationHandle`),
    UNIQUE INDEX `ProviderCustomerAuthorization_customerId_key`(`customerId`),
    INDEX `ProviderCustomerAuthorization_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
