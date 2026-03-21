# Remote Desktop App

This project is a system that allows you to control a computer remotely through a mobile application (Flutter).

## Project Structure

- **mobile_app/**: Mobile application developed with Flutter. It displays the computer's screen and sends mouse/keyboard commands.
- **pc_backend/**: Node.js server and client running on the computer. It captures screenshots and processes commands.

## Installation

### Mobile App
1. Navigate to the `mobile_app` directory.
2. Run the `flutter pub get` command.
3. Start the application.

### PC Backend
1. Navigate to the `pc_backend` directory.
2. Run the `npm install` command.
3. Run the `node server.js` and `node pc-client.js` commands.

## Important Note
Ensure that the `serverUrl` variable in the mobile application is correctly set to your computer's IP address (or `10.0.2.2` for an emulator).
