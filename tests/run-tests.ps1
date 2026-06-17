# Telenor AI-bot — automatiserat testskript
# Skickar alla testfrågor till backend och sparar Q&A-par till fil.
# Kör: .\tests\run-tests.ps1
# Kräver: backend igång på http://localhost:5142

param(
    [string]$BaseUrl = "http://localhost:5142",
    [int]$DelayMs = 1000
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$resultsDir = Join-Path $PSScriptRoot "results"
if (-not (Test-Path $resultsDir)) { New-Item -ItemType Directory -Path $resultsDir | Out-Null }
$outputFile = Join-Path $resultsDir "test_$timestamp.txt"

$questions = @(
    # --- NUMMERPORTERING ---
    @{ topic = "Nummerportering"; text = "Kan jag behalla mitt nummer om jag byter till er?" },
    @{ topic = "Nummerportering"; text = "Hur porterar jag mitt nummer till Telenor?" },
    @{ topic = "Nummerportering"; text = "Jag vill byta operatoer men behalla mitt telefonnummer" },
    @{ topic = "Nummerportering"; text = "Hur lang tid tar det att flytta sitt nummer?" },
    @{ topic = "Nummerportering"; text = "Kostar det nagot att porta numret?" },
    @{ topic = "Nummerportering"; text = "Jag har bindningstid kvar, kan jag anda porta?" },

    # --- ROAMING ---
    @{ topic = "Roaming"; text = "Kan jag anvanda min mobil i Spanien utan extra kostnad?" },
    @{ topic = "Roaming"; text = "Fungerar mitt abonnemang utomlands?" },
    @{ topic = "Roaming"; text = "Vad galler for roaming i USA?" },
    @{ topic = "Roaming"; text = "Hur aktiverar jag roaming?" },
    @{ topic = "Roaming"; text = "Vilka lander ingar i Telenors roaming?" },
    @{ topic = "Roaming"; text = "Kostar det extra att ringa fran Thailand?" },

    # --- ROAMING EDGE CASES ---
    @{ topic = "Roaming edge cases"; text = "Kostar det att ta emot samtal nar jag ar utomlands?" },
    @{ topic = "Roaming edge cases"; text = "Kan jag ringa 112 utomlands?" },
    @{ topic = "Roaming edge cases"; text = "Fungerar internet om jag inte slagit pa roaming?" },
    @{ topic = "Roaming edge cases"; text = "Kan jag dela min data via hotspot nar jag ar i Thailand?" },
    @{ topic = "Roaming edge cases"; text = "Fungerar mitt eSIM utomlands?" },
    @{ topic = "Roaming edge cases"; text = "Jag ar pa kryssning, galler roaming ombord pa fartyget?" },
    @{ topic = "Roaming edge cases"; text = "Kan jag anvanda mobilen pa flygplanet?" },
    @{ topic = "Roaming edge cases"; text = "Min telefon har kopplat upp mot ett norskt nat fast jag ar i Sverige, vad gor jag?" },
    @{ topic = "Roaming edge cases"; text = "Ingar Kanarieoyarna i er roaming?" },
    @{ topic = "Roaming edge cases"; text = "Jag ar i Spanien och vill ringa till Australien, kostar det extra?" },
    @{ topic = "Roaming edge cases"; text = "Fungerar MMS nar jag ar utomlands?" },
    @{ topic = "Roaming edge cases"; text = "Vad hander om jag anvander for mycket data utomlands?" },

    # --- AVSLUTA ABONNEMANG ---
    @{ topic = "Avsluta abonnemang"; text = "Hur sager jag upp mitt abonnemang?" },
    @{ topic = "Avsluta abonnemang"; text = "Vilken uppsagningstid har jag?" },
    @{ topic = "Avsluta abonnemang"; text = "Jag vill avsluta mitt kundavtal hos Telenor" },
    @{ topic = "Avsluta abonnemang"; text = "Kan jag avsluta mitt abonnemang via appen?" },
    @{ topic = "Avsluta abonnemang"; text = "Vad hander om jag har bindningstid kvar nar jag sager upp?" },
    @{ topic = "Avsluta abonnemang"; text = "Hur langer ar uppsagningstiden?" },

    # --- SPARRA SIM-KORT ---
    @{ topic = "Sparra SIM"; text = "Jag har tappat bort min telefon, hur sparrar jag SIM-kortet?" },
    @{ topic = "Sparra SIM"; text = "Mitt SIM-kort ar stulet, vad gor jag?" },
    @{ topic = "Sparra SIM"; text = "Hur blockerar jag mitt kort?" },
    @{ topic = "Sparra SIM"; text = "Kan jag sparra SIM-kortet sjalv?" },
    @{ topic = "Sparra SIM"; text = "Vad kostar ett nytt SIM-kort?" },
    @{ topic = "Sparra SIM"; text = "Hur ringer jag fran utlandet for att sparra mitt SIM?" },

    # --- KONTAKTA KUNDTJANST ---
    @{ topic = "Kontakta kundtjanst"; text = "Hur kontaktar jag Telenors kundtjanst?" },
    @{ topic = "Kontakta kundtjanst"; text = "Vilket nummer ringer jag till Telenor?" },
    @{ topic = "Kontakta kundtjanst"; text = "Nar har ni oppet?" },
    @{ topic = "Kontakta kundtjanst"; text = "Kan jag chatta med er?" },
    @{ topic = "Kontakta kundtjanst"; text = "Ar ni oppna pa helgen?" },
    @{ topic = "Kontakta kundtjanst"; text = "Hur nar jag er fran utlandet?" }
)

function Send-Question {
    param([string]$Question)

    $body = @{
        message  = $Question
        messages = @(@{ role = "user"; content = $Question })
    } | ConvertTo-Json -Compress

    try {
        $resp = Invoke-RestMethod -Uri "$BaseUrl/api/chat" -Method POST `
            -Body $body -ContentType "application/json; charset=utf-8" -TimeoutSec 30
        return $resp.reply
    } catch {
        return "FEL: $($_.Exception.Message)"
    }
}

# Kontrollera att backend svarar
Write-Host "Kontrollerar backend..."
try {
    $health = Invoke-RestMethod -Uri "$BaseUrl/health" -TimeoutSec 5
    Write-Host "Backend OK" -ForegroundColor Green
} catch {
    Write-Host "Backend svarar inte pa $BaseUrl — starta den forst." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Startar $($questions.Count) testfragor..." -ForegroundColor Cyan
Write-Host "Resultat sparas till: $outputFile"
Write-Host ("=" * 70)

$header = "Telenor AI-bot — Automatiserat test`nDatum: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')`nBackend: $BaseUrl`n$("=" * 70)`n"
$header | Out-File -FilePath $outputFile -Encoding utf8

$currentTopic = ""
$passed = 0
$failed = 0

foreach ($q in $questions) {
    if ($q.topic -ne $currentTopic) {
        $currentTopic = $q.topic
        $section = "`n### $currentTopic ###`n"
        Write-Host $section -ForegroundColor Yellow
        $section | Out-File -FilePath $outputFile -Append -Encoding utf8
    }

    Write-Host "Q: $($q.text)" -ForegroundColor White
    $answer = Send-Question -Question $q.text
    Write-Host "A: $answer" -ForegroundColor Gray
    Write-Host ""

    $isError = $answer -like "FEL:*" -or $answer -eq "Nagot gick fel, forsok igen."
    if ($isError) { $failed++ } else { $passed++ }

    $entry = "Q: $($q.text)`nA: $answer`n"
    $entry | Out-File -FilePath $outputFile -Append -Encoding utf8

    if ($DelayMs -gt 0) { Start-Sleep -Milliseconds $DelayMs }
}

$summary = "`n$("=" * 70)`nResultat: $passed OK, $failed FEL av $($questions.Count) fragor`n"
Write-Host $summary -ForegroundColor Cyan
$summary | Out-File -FilePath $outputFile -Append -Encoding utf8

Write-Host "Logg sparad till: $outputFile"
