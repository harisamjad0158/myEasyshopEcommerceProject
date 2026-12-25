resource "azurerm_user_assigned_identity" "mongodb_workload" {
  name                = "id-easyshop-mongodb"
  location            = var.aks_location
  resource_group_name = split("/", module.workload_identity.id)[4]
  tags                = local.common_tags
}

resource "azurerm_federated_identity_credential" "mongodb_workload" {
  name                = "fic-easyshop-mongodb"
  resource_group_name = split("/", azurerm_user_assigned_identity.mongodb_workload.id)[4]
  parent_id           = azurerm_user_assigned_identity.mongodb_workload.id
  audience            = ["api://AzureADTokenExchange"]
  issuer              = module.aks.oidc_issuer_url
  subject             = "system:serviceaccount:easyshop:easyshop-mongodb"
}

output "mongodb_identity_id" {
  value = azurerm_user_assigned_identity.mongodb_workload.id
}

output "mongodb_identity_client_id" {
  value = azurerm_user_assigned_identity.mongodb_workload.client_id
}

output "mongodb_identity_principal_id" {
  value = azurerm_user_assigned_identity.mongodb_workload.principal_id
}