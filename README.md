# Tauri Dictionary App

## Project Overview
The Tauri Dictionary App is a lightweight dictionary tool designed to provide quick definitions while watching shows. It can be accessed via a global hotkey, allowing users to look up words without interrupting their viewing experience.

## Installation
To get started with the Tauri Dictionary App, follow these steps:

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/tauri-dictionary-app.git
   cd tauri-dictionary-app
   ```

2. Install the necessary dependencies:
   ```
   npm install
   ```

3. Set up the Tauri environment:
   Make sure you have Rust and Tauri installed. You can follow the [Tauri installation guide](https://tauri.studio/docs/getting-started/intro) for detailed instructions.

## Configuration
The application currently supports two languages: English and Turkish. You can configure the language options in the `src/config/languages.js` file. Modify the `supportedLanguages` array to include or exclude languages as needed.

## Usage
To use the application:

1. Launch the app:
   ```
   npm run tauri dev
   ```

2. Use the designated global hotkey to trigger the dictionary overlay while watching shows. The overlay will appear with a search box.

3. Enter the word you want to look up in the search box. The definition will be fetched and displayed in the result card.

4. To close the overlay, you can either use the same global hotkey or click the minimize button on the overlay.

## API Usage
The application utilizes the [dictionaryapi.dev](https://api.dictionaryapi.dev/) to fetch word definitions. The `fetchDefinition` function in `src/api/dictionary.js` handles the API requests to retrieve definitions based on user input.

## Contributing
Contributions are welcome! If you'd like to contribute to the Tauri Dictionary App, please follow these steps:

1. Fork the repository.
2. Create a new branch for your feature or bug fix.
3. Make your changes and commit them.
4. Push your branch and create a pull request.

## License
This project is licensed under the MIT License. See the LICENSE file for more details.