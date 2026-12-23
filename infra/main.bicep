// Alles wat haakproject.nl in Azure nodig heeft: een App Service-plan (Linux) en een Web App (Node).
// Wordt uitgevoerd door .github/workflows/infrastructure.yml, in een bestaande resource group.
// Opnieuw uitvoeren kan geen kwaad: Azure wordt dan teruggezet naar wat hier staat.

@description('Azure-regio. Standaard de regio van de resource group.')
param location string = resourceGroup().location

@description('Naam van de Web App. Moet uniek zijn in heel Azure en wordt <naam>.azurewebsites.net.')
@minLength(2)
@maxLength(60)
param appName string

@description('Soort App Service-plan. F1 is gratis, maar werkt niet met een eigen domein. B1 is betaald.')
@allowed([
  'F1'
  'B1'
])
param planSku string = 'B1'

@description('Leeg: eigen App Service-plan. Anders het resource-ID van een bestaand Linux-plan (B1 of hoger) in dezelfde regio, om dat te delen.')
param sharedPlanId string = ''

@description('Eigen domeinnaam zonder www, zoals haakproject.nl. www komt er vanzelf bij. Leeg: geen. Eerst de DNS-records instellen, zie README.')
param customHostname string = ''

var ownPlan = empty(sharedPlanId)
var hasCustomHostname = !empty(customHostname)
var planId = ownPlan ? plan.id : sharedPlanId
// In een andere regio dan de resource group krijgt het plan een eigen naam. Een plan kan niet van regio wisselen,
// dus zo zit een plan van een eerdere poging niet in de weg.
var region = toLower(replace(location, ' ', ''))
var planName = region == resourceGroup().location ? 'plan-${appName}' : 'plan-${appName}-${region}'

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = if (ownPlan) {
  name: planName
  location: location
  kind: 'linux'
  sku: {
    name: planSku
  }
  properties: {
    reserved: true // Linux
  }
}

resource site 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  kind: 'app,linux'
  properties: {
    serverFarmId: planId
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'NODE|24-lts'
      appCommandLine: 'node server.js'
      alwaysOn: !ownPlan || planSku != 'F1'
      healthCheckPath: '/healthz'
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      http20Enabled: true
      appSettings: [
        // De workflow levert een compleet pakket aan; op de server hoeft niets gebouwd te worden.
        { name: 'SCM_DO_BUILD_DURING_DEPLOYMENT', value: 'false' }
        // Domein zonder www: server.js stuurt het door naar www.
        { name: 'PRIMARY_HOST', value: customHostname }
      ]
    }
  }
}

// GitHub logt in met OIDC. De oudere manieren om met een wachtwoord te publiceren staan uit.
resource ftpBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2023-12-01' = {
  parent: site
  name: 'ftp'
  properties: {
    allow: false
  }
}

resource scmBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2023-12-01' = {
  parent: site
  name: 'scm'
  properties: {
    allow: false
  }
}

// Eigen domein met en zonder www, elk met een eigen certificaat. Na elkaar, omdat Azure geen twee wijzigingen
// tegelijk aan dezelfde Web App toelaat.
var customDomains = hasCustomHostname
  ? [
      { hostname: customHostname, dnsRecordType: 'A' }
      { hostname: 'www.${customHostname}', dnsRecordType: 'CName' }
    ]
  : []

@batchSize(1)
module customDomain 'custom-domain.bicep' = [
  for domain in customDomains: {
    name: 'domain-${uniqueString(domain.hostname)}'
    params: {
      appName: site.name
      planId: planId
      location: location
      hostname: domain.hostname
      dnsRecordType: domain.dnsRecordType
    }
  }
]

output appUrl string = 'https://${site.properties.defaultHostName}'
