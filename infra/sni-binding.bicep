// Tweede stap van het eigen domein (zie custom-domain.bicep): zet https aan met het certificaat van Azure.
// Dit is een aparte stap, omdat het certificaat pas gemaakt kan worden als de domeinnaam gekoppeld is.

param appName string
param hostname string
param dnsRecordType string
param thumbprint string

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
    sslState: 'SniEnabled'
    thumbprint: thumbprint
  }
}
