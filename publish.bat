@echo off
rem Usage: publish.bat https://github.com/OWNER/REPO.git [--dry-run]
node "%~dp0scripts\publish-release.js" %*
