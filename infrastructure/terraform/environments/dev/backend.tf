terraform {
  backend "azurerm" {
    resource_group_name  = "rg-easyshop-tfstate"
    storage_account_name = "steasyshop07txskt0"
    container_name       = "tfstate"
    key                  = "easyshop-dev.tfstate"

    use_azuread_auth = true
    use_cli          = true
  }
}
