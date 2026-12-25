resource "azurerm_federated_identity_credential" "easyshop_app" {
  name                = "fic-easyshop-app"
  resource_group_name = split("/", module.workload_identity.id)[4]
  parent_id           = module.workload_identity.id

  audience = ["api://AzureADTokenExchange"]
  issuer   = module.aks.oidc_issuer_url
  subject  = "system:serviceaccount:easyshop:easyshop-app"
}
