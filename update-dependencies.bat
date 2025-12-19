@echo off
REM Script to update dependencies and fix build issues for Windows

echo Cleaning node_modules...
if exist node_modules rmdir /s /q node_modules
if exist .expo rmdir /s /q .expo

echo Cleaning cache...
call npm cache clean --force

echo Installing dependencies...
call npm install

echo Installing specific versions of problematic packages...
call npm install react-native-worklets@0.7.0

echo Clearing Metro bundler cache...
start /b cmd /c "npx react-native start --reset-cache"
timeout /t 5
taskkill /f /im node.exe

echo Dependencies updated successfully!
echo You can now run 'npm run android' or 'npm run ios' to build your app.
