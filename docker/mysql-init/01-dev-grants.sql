-- Development only: a separate database for automated tests, and enough
-- privileges for Prisma to create its temporary "shadow" database.
CREATE DATABASE IF NOT EXISTS smartbiz_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON *.* TO 'smartbiz'@'%';
FLUSH PRIVILEGES;
