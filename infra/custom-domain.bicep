// Koppelt één adres aan de Web App, met een gratis certificaat (B1 of hoger), in drie stappen:
// naam koppelen, certificaat maken, https aanzetten (sni-binding.bicep). Azure vernieuwt het certificaat zelf.

param appName string
param planId string
param location string
param hostname string

@description('A voor het adres zonder www, CName voor www.')
@allowed([
  'A'
  'CName'
])
param dnsRecordType string

resource site 'Microsoft.Web/sites@2023-12-01' existing = {
  name: appName
}

resource binding 'Microsoft.Web/sites/hostNameBindings@2023-12-01' = {
  parent: site
  name: hostname
  properties: {
    siteName: appName
    hostNameType: 'Verified'
    customHostNameDnsRecordType: dnsRecordType
  }
}

resource certificate 'Microsoft.Web/certificates@2023-12-01' = {
  name: '${hostname}-${appName}'
  location: location
  properties: {
    serverFarmId: planId
    canonicalName: hostname
  }
  dependsOn: [
    binding
  ]
}

module https 'sni-binding.bicep' = {
  name: 'https-${uniqueString(hostname)}'
  params: {
    appName: appName
    hostname: hostname
    dnsRecordType: dnsRecordType
    thumbprint: certificate.properties.thumbprint
  }
}
