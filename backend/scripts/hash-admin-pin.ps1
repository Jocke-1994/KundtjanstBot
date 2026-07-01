# Genererar ADMIN_PIN_HASH och ett nytt ADMIN_TOKEN_SECRET lokalt.
# PIN:et skrivs aldrig ut och skickas ingenstans — kör det här scriptet
# på din egen dator och klistra in resultatet i Railways miljövariabler.
#
# Anvandning: pwsh ./hash-admin-pin.ps1

$securePin = Read-Host -Prompt "Ange nytt admin-PIN" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePin)
$pin = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

$iterations = 210000
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()

$salt = New-Object byte[] 16
$rng.GetBytes($salt)

$pbkdf2 = New-Object System.Security.Cryptography.Rfc2898DeriveBytes(
    $pin, $salt, $iterations, [System.Security.Cryptography.HashAlgorithmName]::SHA256)
$hashBytes = $pbkdf2.GetBytes(32)

$saltB64 = [Convert]::ToBase64String($salt)
$hashB64 = [Convert]::ToBase64String($hashBytes)
$adminPinHash = "$iterations.$saltB64.$hashB64"

$secretBytes = New-Object byte[] 32
$rng.GetBytes($secretBytes)
$adminTokenSecret = [Convert]::ToBase64String($secretBytes)

$outFile = Join-Path $PSScriptRoot "admin-pin-hash.txt"
$lines = @(
    "ADMIN_PIN_HASH=$adminPinHash"
    "ADMIN_TOKEN_SECRET=$adminTokenSecret"
)
$lines -join "`r`n" | Set-Content -Path $outFile -Encoding UTF8
$lines -join "`r`n" | Set-Clipboard

Write-Output ""
Write-Output "Klistra in dessa som miljovariabler i Railway (backend-tjansten):"
Write-Output ""
Write-Output "ADMIN_PIN_HASH=$adminPinHash"
Write-Output "ADMIN_TOKEN_SECRET=$adminTokenSecret"
Write-Output ""
Write-Output "OBS: raderna ovan kan radbrytas i terminalen om fonstret ar smalt -- kopiera INTE"
Write-Output "direkt harifran. Bada raderna ar redan kopierade till urklipp (Ctrl+V i Railway),"
Write-Output "och sparade i: $outFile"
Write-Output ""
Write-Output "Ta sedan bort den gamla ADMIN_PIN-variabeln fran Railway, och radera $outFile efterat."
