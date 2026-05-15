# 压力测试脚本

# 登录获取token
$loginResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/login" -Method POST -ContentType "application/json" -Body '{"phone":"13700137000","password":"123456","role":"student"}'
$loginData = $loginResponse.Content | ConvertFrom-Json
$token = $loginData.data.token

Write-Output "Token obtained: $token"

# Test count
$testCount = 100

# Success count
$successCount = 0

# Failure count
$failureCount = 0

# Start test
Write-Output "Starting stress test, total $testCount tests..."

for ($i = 1; $i -le $testCount; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/students/checkin-history" -Method GET -Headers @{"Authorization"="Bearer $token"}
        if ($response.StatusCode -eq 200) {
            $successCount++
            Write-Output "Test ${i}: Success"
        } else {
            $failureCount++
            Write-Output "Test ${i}: Failed, status code: $($response.StatusCode)"
        }
    } catch {
        $failureCount++
        Write-Output "Test ${i}: Exception, error message: $($_.Exception.Message)"
    }
    
    # Random delay to simulate real request interval
    Start-Sleep -Milliseconds (Get-Random -Minimum 10 -Maximum 100)
}

# Output test results
Write-Output "Stress test completed"
Write-Output "Success count: $successCount"
Write-Output "Failure count: $failureCount"
Write-Output "Success rate: $($successCount / $testCount * 100)%"
