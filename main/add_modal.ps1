$filePath = "c:\Users\TU\OneDrive\Desktop\Du_an_xam\FE\src\pages\Practice.jsx"
$content = Get-Content $filePath -Raw

# Modal code to insert
$modalCode = @"

            {/* SRS Modal */}
            <SRSModal 
                isOpen={isSRSModalOpen}
                onClose={() => setIsSRSModalOpen(false)}
                vocabularySets={vocabularySets}
            />
"@

# Insert before the closing tags
$pattern = '(\s+)\}\s*\)\s*}\s*$'
$replacement = "$modalCode`r`n        </div>`r`n    );`r`n}"

# Replace
$newContent = $content -replace '\}\s*\)\s*}\s*$', $replacement

# Write back
Set-Content -Path $filePath -Value $newContent -NoNewline
Write-Host "SRSModal added successfully!"
