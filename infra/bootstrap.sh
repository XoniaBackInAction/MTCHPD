#!/usr/bin/env bash
# Eenmalige voorbereiding: laat GitHub Actions van deze repo inloggen bij Azure, zonder wachtwoord.
# Sonia draait dit één keer in Azure Cloud Shell (Bash), met haar eigen login. Opnieuw draaien kan geen kwaad:
# wat er al is, wordt hergebruikt. Dit script maakt nog geen website en nog niets dat geld kost.
#
# Wat het maakt:
#   - de resource group haakproject-website (als die er nog niet is)
#   - daarin id-github-deploy: de identiteit waarmee GitHub inlogt. Alleen de omgeving "production" van deze
#     repo mag die gebruiken, met de rol Contributor op alleen deze resource group.
#
# Heb je meer dan één subscription? Kies dan eerst de juiste:
#   az account set --subscription "<naam of ID>"
#
# Wil je het App Service-plan van een andere site delen? Geef dan het resource-ID van dat plan mee:
#   SHARED_PLAN_ID="<resource-ID>" bash infra/bootstrap.sh
# De identiteit krijgt dan ook de rol Website Contributor op dat ene plan.
set -euo pipefail

RG="haakproject-website"
LOCATION="westeurope" # alleen gebruikt als de resource group nog niet bestaat
APP="haakproject"     # naam van de Web App
ENVIRONMENT="production"
DEPLOY_ID="id-github-deploy"
SHARED_PLAN_ID="${SHARED_PLAN_ID:-}"

# GitHub zet bij nieuwe repo's ook de nummers van de eigenaar en de repo in het bewijs waarmee het inlogt.
# De nummers staan in: gh api repos/XoniaBackInAction/MTCHPD --jq '.owner.id, .id'
REPO="XoniaBackInAction/MTCHPD"
REPO_WITH_IDS="XoniaBackInAction@144702094/MTCHPD@1504823596"

SUBSCRIPTION_NAME=$(az account show --query name -o tsv)
SUBSCRIPTION_ID=$(az account show --query id -o tsv)
TENANT_ID=$(az account show --query tenantId -o tsv)

echo "Subscription:   $SUBSCRIPTION_NAME"
echo "Resource group: $RG"
read -r -p "Klopt dit? Typ ja om door te gaan: " ANSWER
if [ "$ANSWER" != "ja" ]; then
  echo "Gestopt. Er is niets veranderd."
  exit 1
fi

# --- Resource group ---------------------------------------------------------------------------------------
if [ "$(az group exists --name "$RG")" != "true" ]; then
  az group create --name "$RG" --location "$LOCATION" --output none
fi
RG_LOCATION=$(az group show --name "$RG" --query location -o tsv)
RG_ID=$(az group show --name "$RG" --query id -o tsv)

# --- Identiteit voor GitHub -------------------------------------------------------------------------------
az identity create --name "$DEPLOY_ID" --resource-group "$RG" --location "$RG_LOCATION" --output none
CLIENT_ID=$(az identity show --name "$DEPLOY_ID" --resource-group "$RG" --query clientId -o tsv)
PRINCIPAL_ID=$(az identity show --name "$DEPLOY_ID" --resource-group "$RG" --query principalId -o tsv)

# Beide schrijfwijzen klaarzetten: zonder en met nummers.
for CRED in "github-${ENVIRONMENT}|repo:${REPO}:environment:${ENVIRONMENT}" \
            "github-${ENVIRONMENT}-ids|repo:${REPO_WITH_IDS}:environment:${ENVIRONMENT}"; do
  NAME="${CRED%%|*}"
  SUBJECT="${CRED#*|}"
  if ! az identity federated-credential show --name "$NAME" --identity-name "$DEPLOY_ID" \
       --resource-group "$RG" --output none 2>/dev/null; then
    az identity federated-credential create \
      --name "$NAME" --identity-name "$DEPLOY_ID" --resource-group "$RG" \
      --issuer "https://token.actions.githubusercontent.com" \
      --subject "$SUBJECT" --audiences "api://AzureADTokenExchange" --output none
  fi
done

# --- Rechten ----------------------------------------------------------------------------------------------
assign_role() {
  local role="$1" scope="$2"
  if [ -z "$(az role assignment list --assignee "$PRINCIPAL_ID" --role "$role" --scope "$scope" --query '[0].id' -o tsv)" ]; then
    az role assignment create --assignee-object-id "$PRINCIPAL_ID" --assignee-principal-type ServicePrincipal \
      --role "$role" --scope "$scope" --output none
  fi
}

assign_role "Contributor" "$RG_ID"
if [ -n "$SHARED_PLAN_ID" ]; then
  assign_role "Website Contributor" "$SHARED_PLAN_ID"
fi

cat <<EOF

Klaar. Zet deze waarden zelf in GitHub, bij
Settings > Secrets and variables > Actions > Variables > New repository variable:

  AZURE_CLIENT_ID          $CLIENT_ID
  AZURE_TENANT_ID          $TENANT_ID
  AZURE_SUBSCRIPTION_ID    $SUBSCRIPTION_ID
  AZURE_RESOURCE_GROUP     $RG
  AZURE_WEBAPP_NAME        $APP
EOF
if [ -n "$SHARED_PLAN_ID" ]; then
  echo "  AZURE_SHARED_PLAN_ID     $SHARED_PLAN_ID"
fi
