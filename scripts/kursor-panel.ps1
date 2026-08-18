# Kursor - Control Panel
# Double-click launcher: Kursor Panel.bat (in the Kursor root)
# Everything routes through the existing scripts: kursor-mode.ps1, kursor-goose.ps1

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase
Add-Type -AssemblyName System.Windows.Forms

$KursorRoot = Split-Path -Parent (Split-Path -Parent $PSCommandPath)
$ModeScript = Join-Path $KursorRoot 'scripts\kursor-mode.ps1'
$GooseScript = Join-Path $KursorRoot 'scripts\kursor-goose.ps1'
$OllamaExe = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"

# ---- GPU telemetry (works for any app, not tied to ClipSense) ----
# Total VRAM: biggest qwMemorySize in the display-adapter registry class.
# Used VRAM:  max of "\GPU Local Adapter Memory(*)\Local Usage" across adapters.
$script:GpuTotalGB = 0
try {
  $adapters = Get-ItemProperty 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\*' -ErrorAction SilentlyContinue
  $sizes = @()
  foreach ($a in $adapters) {
    if ($a.'HardwareInformation.qwMemorySize') { $sizes += [double]$a.'HardwareInformation.qwMemorySize' }
  }
  if ($sizes.Count -gt 0) { $script:GpuTotalGB = [math]::Round(($sizes | Measure-Object -Maximum).Maximum / 1GB, 1) }
} catch { $script:GpuTotalGB = 0 }

function Get-GpuFreeGB {
  if ($script:GpuTotalGB -le 0) { return -1 }
  try {
    $samples = (Get-Counter '\GPU Local Adapter Memory(*)\Local Usage' -ErrorAction Stop).CounterSamples
    if ($samples -and $samples.Count -gt 0) {
      $usedGB = (($samples | Measure-Object CookedValue -Maximum).Maximum) / 1GB
      return [math]::Round($script:GpuTotalGB - $usedGB, 1)
    }
  } catch {}
  return -1
}

[xml]$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        Title="Kursor Control" Width="470" Height="720"
        WindowStartupLocation="CenterScreen"
        Background="#17181C" Foreground="#E8E8EA"
        FontFamily="Segoe UI" ResizeMode="CanMinimize">
  <Window.Resources>
    <Style TargetType="Button">
      <Setter Property="Background" Value="#26282F"/>
      <Setter Property="Foreground" Value="#E8E8EA"/>
      <Setter Property="BorderBrush" Value="#3A3D46"/>
      <Setter Property="BorderThickness" Value="1"/>
      <Setter Property="Padding" Value="14,8"/>
      <Setter Property="FontSize" Value="13"/>
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="Button">
            <Border Background="{TemplateBinding Background}"
                    BorderBrush="{TemplateBinding BorderBrush}"
                    BorderThickness="{TemplateBinding BorderThickness}"
                    CornerRadius="7" Padding="{TemplateBinding Padding}">
              <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsMouseOver" Value="True">
                <Setter Property="Background" Value="#32353E"/>
              </Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style TargetType="ComboBox">
      <Setter Property="Background" Value="#26282F"/>
      <Setter Property="Foreground" Value="#E8E8EA"/>
      <Setter Property="Padding" Value="10,6"/>
      <Setter Property="FontSize" Value="13"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ComboBox">
            <Grid>
              <ToggleButton Background="{TemplateBinding Background}"
                            BorderBrush="#3A3D46" BorderThickness="1" Focusable="False"
                            IsChecked="{Binding IsDropDownOpen, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                            ClickMode="Press">
                <ToggleButton.Template>
                  <ControlTemplate TargetType="ToggleButton">
                    <Border Background="{TemplateBinding Background}"
                            BorderBrush="{TemplateBinding BorderBrush}"
                            BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="6">
                      <Path Data="M 0 0 L 5 5 L 10 0 Z" Fill="#C9CED6"
                            HorizontalAlignment="Right" VerticalAlignment="Center" Margin="0,0,10,0"/>
                    </Border>
                  </ControlTemplate>
                </ToggleButton.Template>
              </ToggleButton>
              <ContentPresenter IsHitTestVisible="False"
                                Content="{TemplateBinding SelectionBoxItem}"
                                ContentTemplate="{TemplateBinding SelectionBoxItemTemplate}"
                                ContentTemplateSelector="{TemplateBinding ItemTemplateSelector}"
                                Margin="12,3,30,3" VerticalAlignment="Center" HorizontalAlignment="Left"/>
              <Popup Placement="Bottom" IsOpen="{TemplateBinding IsDropDownOpen}"
                     AllowsTransparency="True" Focusable="False" PopupAnimation="Slide">
                <Border Background="#1F2126" BorderBrush="#3A3D46" BorderThickness="1" CornerRadius="6"
                        MinWidth="{TemplateBinding ActualWidth}" MaxHeight="{TemplateBinding MaxDropDownHeight}"
                        SnapsToDevicePixels="True">
                  <ScrollViewer>
                    <ItemsPresenter/>
                  </ScrollViewer>
                </Border>
              </Popup>
            </Grid>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style TargetType="ComboBoxItem">
      <Setter Property="Background" Value="#1F2126"/>
      <Setter Property="Foreground" Value="#E8E8EA"/>
      <Setter Property="Padding" Value="12,7"/>
      <Setter Property="Template">
        <Setter.Value>
          <ControlTemplate TargetType="ComboBoxItem">
            <Border Background="{TemplateBinding Background}" Padding="{TemplateBinding Padding}">
              <ContentPresenter/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property="IsHighlighted" Value="True">
                <Setter Property="Background" Value="#2B4A80"/>
              </Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
    <Style TargetType="PasswordBox">
      <Setter Property="Background" Value="#26282F"/>
      <Setter Property="Foreground" Value="#E8E8EA"/>
      <Setter Property="BorderBrush" Value="#3A3D46"/>
      <Setter Property="Padding" Value="8,5"/>
      <Setter Property="FontSize" Value="12"/>
    </Style>
    <Style TargetType="CheckBox">
      <Setter Property="Foreground" Value="#E8E8EA"/>
      <Setter Property="FontSize" Value="12"/>
    </Style>
  </Window.Resources>

  <ScrollViewer VerticalScrollBarVisibility="Auto">
  <StackPanel Margin="20">

    <TextBlock Text="KURSOR" FontSize="26" FontWeight="Bold" Margin="0,4,0,0"/>
    <TextBlock Text="local AI workbench control" FontSize="12" Foreground="#B9BFC9" Margin="0,0,0,14"/>

    <!-- Status -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <StackPanel Orientation="Horizontal">
          <Ellipse Name="ServerDot" Width="10" Height="10" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Name="ServerText" Text="Ollama: checking..." FontSize="14" FontWeight="SemiBold"/>
          <Button Name="BtnRefresh" Content="Refresh" Margin="0,0,0,0" Padding="10,4" FontSize="11"
                  HorizontalAlignment="Right" VerticalAlignment="Center"/>
        </StackPanel>
        <StackPanel Orientation="Horizontal" Margin="0,8,0,0">
          <Ellipse Name="GpuDot" Width="10" Height="10" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Name="GpuText" Text="GPU: checking..." FontSize="12" Foreground="#C9CED6"/>
        </StackPanel>
        <TextBlock Name="ProfileText" Text="Profile: ..." FontSize="12" Foreground="#C9CED6" Margin="0,6,0,0"/>
        <TextBlock Name="ModelsText" Text="Loaded models: ..." FontSize="12" Foreground="#C9CED6"
                   Margin="0,4,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- VRAM profile -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="VRAM / RAM PROFILE" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <UniformGrid Columns="2">
          <Button Name="BtnEco" Content="Eco  (AV running)" Margin="0,0,5,0"/>
          <Button Name="BtnBoost" Content="Boost  (free machine)" Margin="5,0,0,0"/>
        </UniformGrid>
        <TextBlock Name="ProfileNote" Text="" FontSize="11" Foreground="#B9BFC9" Margin="0,8,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- Codebase search (embedder) -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="CODEBASE SEARCH" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <Button Name="BtnCodebase" Content="Codebase search: checking..."/>
        <TextBlock Name="CodebaseNote" Text="" FontSize="11" Foreground="#B9BFC9" Margin="0,8,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- Goose launch -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="GOOSE AGENT" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <TextBlock Text="Permission mode" FontSize="11" Foreground="#C9CED6"/>
        <ComboBox Name="CbMode" Margin="0,4,0,8" SelectedIndex="0">
          <ComboBoxItem Content="smart_approve - safe default"/>
          <ComboBoxItem Content="approve - ask every time"/>
          <ComboBoxItem Content="auto - full bypass"/>
          <ComboBoxItem Content="chat - no edits, no commands"/>
        </ComboBox>
        <TextBlock Text="Provider" FontSize="11" Foreground="#C9CED6"/>
        <ComboBox Name="CbProvider" Margin="0,4,0,8" SelectedIndex="0">
          <ComboBoxItem Content="ollama - local Qwen"/>
          <ComboBoxItem Content="tokenrouter - free Kimi K3 (TOKENROUTER_API_KEY)"/>
          <ComboBoxItem Content="gemini - cloud (GEMINI_API_KEY)"/>
          <ComboBoxItem Content="claude - cloud (ANTHROPIC_API_KEY)"/>
          <ComboBoxItem Content="kimi - cloud (MOONSHOT_API_KEY)"/>
        </ComboBox>
        <TextBlock Text="Local brain (ollama only)" FontSize="11" Foreground="#C9CED6"/>
        <ComboBox Name="CbLocalModel" Margin="0,4,0,10" SelectedIndex="0">
          <ComboBoxItem Content="7B - eco, fits beside AV engines"/>
          <ComboBoxItem Content="14B - boost only, needs about 9 GB VRAM"/>
        </ComboBox>
        <Button Name="BtnGoose" Content="Launch Goose terminal" Background="#2B4A80"/>
      </StackPanel>
    </Border>

    <!-- Ask in plain English -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="ASK IN PLAIN ENGLISH" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <TextBox Name="AskBox" Background="#26282F" Foreground="#E8E8EA" BorderBrush="#3A3D46"
                 Padding="10,7" FontSize="13" TextWrapping="Wrap" AcceptsReturn="True" MinHeight="52"/>
        <TextBlock Text="Type a normal sentence. A Goose terminal opens already working on it - no commands needed."
                   FontSize="11" Foreground="#B9BFC9" Margin="0,4,0,8" TextWrapping="Wrap"/>
        <StackPanel Orientation="Horizontal">
          <Button Name="BtnAsk" Content="Ask Kursor" Background="#2B4A80" Padding="16,6"/>
          <Button Name="BtnAskPlan" Content="Plan it first" Background="#3A5A40" Padding="16,6" Margin="8,0,0,0"
                  ToolTip="Goose writes a step-by-step plan and waits for your OK before it touches anything"/>
        </StackPanel>
      </StackPanel>
    </Border>

    <!-- Preferences: API keys -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="PREFERENCES - API KEYS" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <TextBlock Text="Keys are saved to your Windows user account, never to any file. After saving, restart VS Code and open terminals."
                   FontSize="11" Foreground="#B9BFC9" Margin="0,0,0,8" TextWrapping="Wrap"/>
        <StackPanel Orientation="Horizontal" Margin="0,0,0,6">
          <Ellipse Name="GemDot" Width="9" Height="9" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Text="Gemini (Google)" Width="120" VerticalAlignment="Center" FontSize="12"/>
          <PasswordBox Name="KeyGemini" Width="230" PasswordChar="*"/>
        </StackPanel>
        <StackPanel Orientation="Horizontal" Margin="0,0,0,6">
          <Ellipse Name="ClaudeDot" Width="9" Height="9" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Text="Claude (Anthropic)" Width="120" VerticalAlignment="Center" FontSize="12"/>
          <PasswordBox Name="KeyClaude" Width="230" PasswordChar="*"/>
        </StackPanel>
        <StackPanel Orientation="Horizontal" Margin="0,0,0,6">
          <Ellipse Name="KimiDot" Width="9" Height="9" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Text="Kimi (Moonshot)" Width="120" VerticalAlignment="Center" FontSize="12"/>
          <PasswordBox Name="KeyKimi" Width="230" PasswordChar="*"/>
        </StackPanel>
        <StackPanel Orientation="Horizontal" Margin="0,0,0,8">
          <Ellipse Name="TrDot" Width="9" Height="9" Fill="#6B7078" Margin="0,0,8,0" VerticalAlignment="Center"/>
          <TextBlock Text="TokenRouter (free)" Width="120" VerticalAlignment="Center" FontSize="12"/>
          <PasswordBox Name="KeyTokenRouter" Width="230" PasswordChar="*"/>
        </StackPanel>
        <Button Name="BtnSaveKeys" Content="Save keys"/>
        <TextBlock Name="KeysNote" Text="Green dot = a key is already saved for that service." FontSize="11"
                   Foreground="#B9BFC9" Margin="0,8,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- Panic: free all VRAM instantly -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <Button Name="BtnPanic" Content="PANIC - unload all models from VRAM"
                Background="#7A2E2E" BorderBrush="#A84848" FontWeight="SemiBold"/>
        <TextBlock Name="PanicNote" Text="Instantly frees GPU memory for ClipSense or any heavy app. Models reload on demand - nothing is lost."
                   FontSize="11" Foreground="#B9BFC9" Margin="0,8,0,0" TextWrapping="Wrap"/>
      </StackPanel>
    </Border>

    <!-- Tools -->
    <Border Background="#1F2126" CornerRadius="10" Padding="14" Margin="0,0,0,12">
      <StackPanel>
        <TextBlock Text="TOOLS" FontSize="11" FontWeight="SemiBold" Foreground="#B9BFC9" Margin="0,0,0,8"/>
        <Button Name="BtnOpenProject" Content="Open project in VS Code..." Margin="0,0,0,6"/>
        <Button Name="BtnOpenKursor" Content="Open Kursor folder"/>
      </StackPanel>
    </Border>

    <TextBlock Text="Autocomplete toggle is Ctrl+Alt+A inside VS Code. Mid-session Goose mode: /mode auto"
               FontSize="10.5" Foreground="#6B7078" TextWrapping="Wrap" Margin="0,0,0,8"/>
  </StackPanel>
  </ScrollViewer>
</Window>
"@

$reader = New-Object System.Xml.XmlNodeReader $xaml
$window = [Windows.Markup.XamlReader]::Load($reader)

$ServerDot      = $window.FindName('ServerDot')
$ServerText     = $window.FindName('ServerText')
$GpuDot         = $window.FindName('GpuDot')
$GpuText        = $window.FindName('GpuText')
$ProfileText    = $window.FindName('ProfileText')
$ModelsText     = $window.FindName('ModelsText')
$ProfileNote    = $window.FindName('ProfileNote')
$PanicNote      = $window.FindName('PanicNote')
$CbMode         = $window.FindName('CbMode')
$CbProvider     = $window.FindName('CbProvider')
$CbLocalModel   = $window.FindName('CbLocalModel')
$BtnCodebase    = $window.FindName('BtnCodebase')
$CodebaseNote   = $window.FindName('CodebaseNote')
$GemDot         = $window.FindName('GemDot')
$ClaudeDot      = $window.FindName('ClaudeDot')
$KimiDot        = $window.FindName('KimiDot')
$KeyGemini      = $window.FindName('KeyGemini')
$KeyClaude      = $window.FindName('KeyClaude')
$KeyKimi        = $window.FindName('KeyKimi')
$KeysNote       = $window.FindName('KeysNote')
$TrDot          = $window.FindName('TrDot')
$KeyTokenRouter = $window.FindName('KeyTokenRouter')

$script:EmbedderLoaded = $false

function Get-LoadedModels {
  try {
    $ps = Invoke-RestMethod 'http://localhost:11434/api/ps' -TimeoutSec 3
    if ($ps.models) { return $ps.models }
  } catch {}
  return @()
}

function Update-GpuLine {
  $free = Get-GpuFreeGB
  if ($free -lt 0) {
    $GpuDot.Fill = '#6B7078'
    $GpuText.Text = 'GPU: telemetry unavailable'
    return
  }
  $total = $script:GpuTotalGB
  $pctFree = $free / $total
  if ($pctFree -ge 0.55)    { $GpuDot.Fill = '#3FB950' }
  elseif ($pctFree -ge 0.3) { $GpuDot.Fill = '#D9A21E' }
  else                       { $GpuDot.Fill = '#D64545' }
  $GpuText.Text = "GPU: $free GB free of $total GB (all apps counted)"
}

function Update-Status {
  # Ollama server + loaded models
  try {
    $v = Invoke-RestMethod 'http://localhost:11434/api/version' -TimeoutSec 3
    $ServerDot.Fill = '#3FB950'
    $ServerText.Text = "Ollama: running  (v$($v.version))"
    $models = Get-LoadedModels
    if ($models.Count -gt 0) {
      $lines = $models | ForEach-Object {
        $gb = [math]::Round($_.size_vram / 1GB, 1)
        "  $($_.name)  -  $gb GB VRAM"
      }
      $ModelsText.Text = "Loaded models:`n" + ($lines -join "`n")
    } else {
      $ModelsText.Text = 'Loaded models: none (0 GB VRAM - idle)'
    }
  } catch {
    $ServerDot.Fill = '#D64545'
    $ServerText.Text = 'Ollama: not running'
    $ModelsText.Text = 'Start it from the Start menu, or switch a profile below.'
    $models = @()
  }

  # Current profile from persisted env vars
  $m = [System.Environment]::GetEnvironmentVariable('OLLAMA_MAX_LOADED_MODELS', 'User')
  $n = [System.Environment]::GetEnvironmentVariable('OLLAMA_NUM_PARALLEL', 'User')
  $f = [System.Environment]::GetEnvironmentVariable('OLLAMA_FLASH_ATTENTION', 'User')
  if ($m -eq '2' -and $n -eq '1')      { $p = 'eco  (2 models, 1 parallel)' }
  elseif ($m -eq '3' -and $n -eq '2')  { $p = 'boost  (3 models, 2 parallel)' }
  else                                  { $p = "custom  (models=$m, parallel=$n, flash=$f)" }
  $ProfileText.Text = "Profile: $p"

  Update-GpuLine
  Update-CodebaseButton $models
  Update-KeyDots
}

function Update-CodebaseButton($models) {
  $emb = $models | Where-Object { $_.name -like 'nomic-embed-text*' } | Select-Object -First 1
  if ($emb) {
    $script:EmbedderLoaded = $true
    $mins = -1
    try {
      if ($emb.expires_at) {
        $mins = [int](([datetime]$emb.expires_at) - (Get-Date)).TotalMinutes
      }
    } catch { $mins = -1 }
    if ($mins -ge 0 -and $mins -lt 1) {
      $BtnCodebase.Background = '#B25E1E'
      $BtnCodebase.BorderBrush = '#D9772E'
      $BtnCodebase.Content = 'Codebase search: TIMING OUT - click to keep on'
      $CodebaseNote.Text = 'The search helper unloads in under a minute. Click to keep it alive.'
    } elseif ($mins -ge 1) {
      $BtnCodebase.Background = '#1E5C2E'
      $BtnCodebase.BorderBrush = '#3FB950'
      $BtnCodebase.Content = "Codebase search: ON ($mins min left) - click to turn off"
      $CodebaseNote.Text = 'Fast whole-folder search is warm. It unloads itself after a few quiet minutes.'
    } else {
      $BtnCodebase.Background = '#1E5C2E'
      $BtnCodebase.BorderBrush = '#3FB950'
      $BtnCodebase.Content = 'Codebase search: ON - click to turn off'
      $CodebaseNote.Text = 'Fast whole-folder search is warm.'
    }
  } else {
    $script:EmbedderLoaded = $false
    $BtnCodebase.Background = '#26282F'
    $BtnCodebase.BorderBrush = '#3A3D46'
    $BtnCodebase.Content = 'Codebase search: OFF - click to turn on'
    $CodebaseNote.Text = 'Turns on the tiny search helper (about 300 MB) that powers whole-folder search. In eco mode it may bump a Qwen model out of VRAM.'
  }
}

function Update-KeyDots {
  $g = [System.Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')
  $g2 = [System.Environment]::GetEnvironmentVariable('GOOGLE_API_KEY', 'User')
  $a = [System.Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'User')
  $k = [System.Environment]::GetEnvironmentVariable('MOONSHOT_API_KEY', 'User')
  $t = [System.Environment]::GetEnvironmentVariable('TOKENROUTER_API_KEY', 'User')
  $GemDot.Fill = $(if ($g -or $g2) { '#3FB950' } else { '#6B7078' })
  $ClaudeDot.Fill = $(if ($a) { '#3FB950' } else { '#6B7078' })
  $KimiDot.Fill = $(if ($k) { '#3FB950' } else { '#6B7078' })
  $TrDot.Fill = $(if ($t) { '#3FB950' } else { '#6B7078' })
}

# ---- General VRAM guard: returns $true if it is OK to proceed ----
function Confirm-VramHeadroom($needGB, $what) {
  $free = Get-GpuFreeGB
  if ($free -lt 0) { return $true }   # no telemetry: do not block
  if ($free -ge $needGB) { return $true }
  $msg = "VRAM GUARD`n`nOnly $free GB of $($script:GpuTotalGB) GB GPU memory is free right now (other apps are holding the rest).`n`n$what wants about $needGB GB. Going ahead may force models into slow CPU mode or evict other models.`n`nTip: hit PANIC first if Ollama is holding memory, or close heavy apps.`n`nProceed anyway?"
  $r = [System.Windows.MessageBox]::Show($msg, 'Kursor VRAM Guard', 'YesNo', 'Warning')
  return ($r -eq 'Yes')
}

function Set-Profile($profile) {
  if ($profile -eq 'boost') {
    # Worst realistic boost set: 14B + 7B + 1.5B + embedder ~ 15.6 GB; ask for 16 GB headroom
    if (-not (Confirm-VramHeadroom 16 'Boost mode with the big model set')) { return }
  }
  $ProfileNote.Text = "Applying $profile - Ollama restarts, this takes a few seconds..."
  Start-Job -ScriptBlock {
    param($script, $profile)
    & powershell -NoProfile -ExecutionPolicy Bypass -File $script $profile
  } -ArgumentList $ModeScript, $profile | Out-Null
  Start-Sleep -Seconds 6
  Update-Status
  $ProfileNote.Text = "$profile applied."
}

function Get-LocalModelArg {
  if ($CbLocalModel.SelectedIndex -eq 1) { return '14b' }
  return '7b'
}

function Guard-14B {
  # Only applies when the ollama provider + 14B brain are selected
  $provider = ($CbProvider.SelectedItem.Content -split ' ')[0]
  if ($provider -eq 'ollama' -and (Get-LocalModelArg) -eq '14b') {
    return (Confirm-VramHeadroom 11 'The 14B model')
  }
  return $true
}

$window.FindName('BtnRefresh').Add_Click({ Update-Status })
$window.FindName('BtnEco').Add_Click({ Set-Profile 'eco' })
$window.FindName('BtnBoost').Add_Click({ Set-Profile 'boost' })

$BtnCodebase.Add_Click({
  if ($script:EmbedderLoaded) {
    # Turn off (or keep-alive when it was about to time out)
    $CodebaseNote.Text = 'Turning off...'
    & $OllamaExe stop nomic-embed-text 2>&1 | Out-Null
  } else {
    $CodebaseNote.Text = 'Warming up the search helper...'
    try {
      Invoke-RestMethod 'http://localhost:11434/api/embeddings' -Method Post -TimeoutSec 60 `
        -ContentType 'application/json' `
        -Body '{"model":"nomic-embed-text","input":"warmup"}' | Out-Null
    } catch {
      $CodebaseNote.Text = 'Could not reach Ollama. Is it running?'
    }
  }
  Update-Status
})

$window.FindName('BtnPanic').Add_Click({
  $PanicNote.Text = 'Unloading all models...'
  try {
    $models = Get-LoadedModels
    if ($models.Count -gt 0) {
      foreach ($m in $models) {
        & $OllamaExe stop $m.name 2>&1 | Out-Null
      }
      $PanicNote.Text = "Unloaded $($models.Count) model(s) - VRAM is free. They reload automatically on next use."
    } else {
      $PanicNote.Text = 'Nothing was loaded - VRAM already free.'
    }
  } catch {
    $PanicNote.Text = 'Ollama is not reachable - it may already be stopped.'
  }
  Update-Status
})

$window.FindName('BtnGoose').Add_Click({
  if (-not (Guard-14B)) { return }
  $mode = ($CbMode.SelectedItem.Content -split ' ')[0]
  $provider = ($CbProvider.SelectedItem.Content -split ' ')[0]
  Start-Process powershell -ArgumentList @(
    '-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', "`"$GooseScript`"", '-Mode', $mode, '-Provider', $provider,
    '-LocalModel', (Get-LocalModelArg)
  )
})

$window.FindName('BtnAsk').Add_Click({
  $sentence = $window.FindName('AskBox').Text.Trim()
  if ($sentence -eq '') { return }
  if (-not (Guard-14B)) { return }
  $mode = ($CbMode.SelectedItem.Content -split ' ')[0]
  $provider = ($CbProvider.SelectedItem.Content -split ' ')[0]
  $window.FindName('AskBox').Text = ''
  Start-Process powershell -ArgumentList @(
    '-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', "`"$GooseScript`"", '-Mode', $mode, '-Provider', $provider,
    '-LocalModel', (Get-LocalModelArg), '-Prompt', "`"$sentence`""
  )
})

$window.FindName('BtnAskPlan').Add_Click({
  $sentence = $window.FindName('AskBox').Text.Trim()
  if ($sentence -eq '') { return }
  if (-not (Guard-14B)) { return }
  $sentence = "First, write a short step-by-step plan for this task and show it to me. Wait for my approval before doing anything. My request: " + $sentence
  $mode = ($CbMode.SelectedItem.Content -split ' ')[0]
  $provider = ($CbProvider.SelectedItem.Content -split ' ')[0]
  $window.FindName('AskBox').Text = ''
  Start-Process powershell -ArgumentList @(
    '-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass',
    '-File', "`"$GooseScript`"", '-Mode', $mode, '-Provider', $provider,
    '-LocalModel', (Get-LocalModelArg), '-Prompt', "`"$sentence`""
  )
})

$window.FindName('BtnSaveKeys').Add_Click({
  $saved = @()
  if ($KeyGemini.Password -ne '') {
    [System.Environment]::SetEnvironmentVariable('GEMINI_API_KEY', $KeyGemini.Password, 'User')
    [System.Environment]::SetEnvironmentVariable('GOOGLE_API_KEY', $KeyGemini.Password, 'User')
    $KeyGemini.Password = ''
    $saved += 'Gemini'
  }
  if ($KeyClaude.Password -ne '') {
    [System.Environment]::SetEnvironmentVariable('ANTHROPIC_API_KEY', $KeyClaude.Password, 'User')
    $KeyClaude.Password = ''
    $saved += 'Claude'
  }
  if ($KeyKimi.Password -ne '') {
    [System.Environment]::SetEnvironmentVariable('MOONSHOT_API_KEY', $KeyKimi.Password, 'User')
    $KeyKimi.Password = ''
    $saved += 'Kimi'
  }
  if ($KeyTokenRouter.Password -ne '') {
    [System.Environment]::SetEnvironmentVariable('TOKENROUTER_API_KEY', $KeyTokenRouter.Password, 'User')
    $KeyTokenRouter.Password = ''
    $saved += 'TokenRouter'
  }
  if ($saved.Count -gt 0) {
    $KeysNote.Text = "Saved: $($saved -join ', '). Restart VS Code and any open terminals so they pick it up."
  } else {
    $KeysNote.Text = 'Nothing new typed - paste a key into a box first.'
  }
  Update-KeyDots
})

$window.FindName('BtnOpenProject').Add_Click({
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  $dlg.Description = 'Pick a project folder to open in VS Code'
  if ($dlg.ShowDialog() -eq 'OK') {
    Start-Process "$env:LOCALAPPDATA\Programs\Microsoft VS Code\bin\code.cmd" -ArgumentList "`"$($dlg.SelectedPath)`""
  }
})

$window.FindName('BtnOpenKursor').Add_Click({
  Start-Process explorer.exe -ArgumentList "`"$KursorRoot`""
})

# Auto-refresh every 5 seconds so GPU pressure and the codebase countdown stay live
$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds(5)
$timer.Add_Tick({ Update-Status })
$timer.Start()

$window.Add_Loaded({ Update-Status })
[void]$window.ShowDialog()
