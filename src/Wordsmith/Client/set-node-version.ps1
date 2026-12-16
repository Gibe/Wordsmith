if (Test-Path .nvmrc -PathType Any) {
    $versionDesired = $(Get-Content .nvmrc).replace( 'v', '' );
}
if ($versionDesired -eq "") {
    Write-Host "A node version was not found in the project's .nvmrc file" -ForegroundColor DarkGreen
}
else {
    Write-Host "Requesting version '$($versionDesired)'" -ForegroundColor DarkGreen
    $response = nvm use $versionDesired;
    if ($response -match 'is not installed') {
        if ($response -match '64-bit') {
            $response = nvm install $versionDesired x64
        }
        else {
            $response = nvm install $versionDesired x86
        }
        Write-Host $response -ForegroundColor DarkGreen

        $response = nvm use $versionDesired;
    }

    Write-Host $response -ForegroundColor DarkGreen
}
