-- 003_enable_tde.sql (SQL Server Transparent Data Encryption)
USE master;
GO

IF NOT EXISTS (SELECT * FROM sys.symmetric_keys WHERE name = '##MS_DatabaseMasterKey##')
    CREATE MASTER KEY ENCRYPTION BY PASSWORD = 'StrongTdeMasterKey123!';
GO

IF NOT EXISTS (SELECT * FROM sys.certificates WHERE name = 'KaajBD_TDE_Cert')
    CREATE CERTIFICATE KaajBD_TDE_Cert WITH SUBJECT = 'KaajBD TDE Certificate';
GO

USE kaajbd_saas;
GO

IF NOT EXISTS (SELECT * FROM sys.dm_database_encryption_keys WHERE database_id = DB_ID('kaajbd_saas'))
    CREATE DATABASE ENCRYPTION KEY
    WITH ALGORITHM = AES_256
    ENCRYPTION BY SERVER CERTIFICATE KaajBD_TDE_Cert;
GO

ALTER DATABASE kaajbd_saas SET ENCRYPTION ON;
GO
