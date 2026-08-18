# Kursor Studio helper: prints "freeGB|totalGB|profile" for the extension status bar.
$total = 0
try {
  $adapters = Get-ItemProperty 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\*' -ErrorAction SilentlyContinue
  $sizes = @()
  foreach ($a in $adapters) {
    if ($a.'HardwareInformation.qwMemorySize') { $sizes += [double]$a.'HardwareInformation.qwMemorySize' }
  }
  if ($sizes.Count -gt 0) { $total = [math]::Round(($sizes | Measure-Object -Maximum).Maximum / 1GB, 1) }
} catch { $total = 0 }

$free = -1
if ($total -gt 0) {
  try {
    $samples = (Get-Counter '\GPU Local Adapter Memory(*)\Local Usage' -ErrorAction Stop).CounterSamples
    if ($samples -and $samples.Count -gt 0) {
      $used = (($samples | Measure-Object CookedValue -Maximum).Maximum) / 1GB
      $free = [math]::Round($total - $used, 1)
    }
  } catch { $free = -1 }
}

$m = [System.Environment]::GetEnvironmentVariable('OLLAMA_MAX_LOADED_MODELS', 'User')
$n = [System.Environment]::GetEnvironmentVariable('OLLAMA_NUM_PARALLEL', 'User')
if ($m -eq '2' -and $n -eq '1') { $profile = 'eco' }
elseif ($m -eq '3' -and $n -eq '2') { $profile = 'boost' }
else { $profile = 'custom' }

Write-Output "$free|$total|$profile"
