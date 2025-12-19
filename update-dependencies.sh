#!/bin/bash
# Script to update dependencies and fix build issues

echo "Cleaning node_modules..."
rm -rf node_modules
rm -rf .expo

echo "Cleaning cache..."
npm cache clean --force

echo "Installing dependencies..."
npm install

echo "Installing specific versions of problematic packages..."
npm install react-native-worklets@0.7.0

echo "Clearing Metro bundler cache..."
npx react-native start --reset-cache &
sleep 5
pkill -f "react-native start"

echo "Dependencies updated successfully!"
echo "You can now run 'npm run android' or 'npm run ios' to build your app."


