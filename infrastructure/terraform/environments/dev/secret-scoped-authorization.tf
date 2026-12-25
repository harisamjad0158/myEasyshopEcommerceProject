resource "azurerm_role_assignment" "application_secret_access" {
  for_each = toset([
    "easyshop-jwt-secret",
    "easyshop-mongodb-uri"
  ])

  scope                            = "${module.key_vault.id}/secrets/${each.key}"
  role_definition_name             = "Key Vault Secrets User"
  principal_id                     = module.workload_identity.principal_id
  skip_service_principal_aad_check = true
}

resource "azurerm_role_assignment" "database_secret_access" {
  for_each = toset([
    "mongodb-root-password",
    "mongodb-app-password",
    "mongodb-replica-keyfile"
  ])

  scope                            = "${module.key_vault.id}/secrets/${each.key}"
  role_definition_name             = "Key Vault Secrets User"
  principal_id                     = azurerm_user_assigned_identity.mongodb_workload.principal_id
  skip_service_principal_aad_check = true
}