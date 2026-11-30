-- Shopify sends the complete granted-scope list in APP_SCOPES_UPDATE.
-- It can exceed the legacy VARCHAR(191) column used by this app.
ALTER TABLE `Session` MODIFY `scope` TEXT NULL;
