-- 002_rls_policies.sql (SQL Server Row-Level Security)

CREATE SCHEMA Security;
GO

CREATE FUNCTION Security.fn_TenantFilter(@TenantId UNIQUEIDENTIFIER)
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN SELECT 1 AS FilterResult
WHERE @TenantId = CAST(SESSION_CONTEXT(N'TenantId') AS UNIQUEIDENTIFIER);
GO

CREATE SECURITY POLICY Security.TenantIsolationPolicy
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Users,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Users AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.TenantPageMappings,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.TenantPageMappings AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Products,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Products AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.ProductVariants,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.ProductVariants AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Orders,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.Orders AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.OrderItems,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.OrderItems AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.CourierConsignments,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.CourierConsignments AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.MfsTransactions,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.MfsTransactions AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.CustomerRiskProfiles,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.CustomerRiskProfiles AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.PosApiKeys,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.PosApiKeys AFTER INSERT,
    ADD FILTER PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.OtpVerifications,
    ADD BLOCK PREDICATE Security.fn_TenantFilter(TenantId) ON dbo.OtpVerifications AFTER INSERT
WITH (STATE = ON);
GO
