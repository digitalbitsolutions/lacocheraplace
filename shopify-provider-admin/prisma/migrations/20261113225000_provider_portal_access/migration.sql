CREATE TABLE `ProviderPortalInvite` (
    `id` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `applicationHandle` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `acceptedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ProviderPortalInvite_applicationId_key`(`applicationId`),
    UNIQUE INDEX `ProviderPortalInvite_applicationHandle_key`(`applicationHandle`),
    UNIQUE INDEX `ProviderPortalInvite_tokenHash_key`(`tokenHash`),
    INDEX `ProviderPortalInvite_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProviderPortalSession` (
    `id` VARCHAR(191) NOT NULL,
    `applicationHandle` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ProviderPortalSession_tokenHash_key`(`tokenHash`),
    INDEX `ProviderPortalSession_applicationHandle_idx`(`applicationHandle`),
    INDEX `ProviderPortalSession_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
