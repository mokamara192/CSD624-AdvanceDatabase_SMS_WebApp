CREATE TABLE dbo.SystemUsers (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(150) NOT NULL,
    Role NVARCHAR(50) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1
);

SELECT *
FROM dbo.SystemUsers;

SELECT 
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'SystemUsers'
ORDER BY ORDINAL_POSITION;

INSERT INTO dbo.SystemUsers
    (Username, PasswordHash, FullName, Role, IsActive)
VALUES
    ('admin', '$$b$12$RR9wtYNG6vyeMZCZ/hubpuzev$FK2TSmO8HHyqmgE/NDLKcUJA9tG', 'Super Admin', 'Admin', 1);

    SELECT
    UserID,
    Username,
    FullName,
    Role,
    IsActive
FROM dbo.SystemUsers;