$files = Get-ChildItem -Path 'd:\proyectos\pakova' -Recurse -File -Include *.tsx,*.jsx,*.js,*.ts
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $new = $content -replace 'w-4 h-4','icon-sm' -replace 'w-5 h-5','icon-md' -replace 'w-6 h-6','icon-md' -replace 'w-3 h-3','icon-sm' -replace 'w-8 h-8','icon-lg'
    if ($new -ne $content) {
        Set-Content -Path $file.FullName -Value $new -Encoding UTF8
    }
}
