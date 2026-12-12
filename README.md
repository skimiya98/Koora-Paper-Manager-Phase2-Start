
# Koora Paper Manager

## Project Overview

Koora Paper Manager is a web-based application prototype designed to manage academic papers and support collaboration between researchers.

The system provides features for paper management, tag organization, user management, suggestion submission, and administrative reporting.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- JSON
- Browser Local Storage
- Visual Studio Code
- Live Server

## Project Structure

```text
Koora-Paper-Manager/
│
├── assets/
│   └── papers/
│       └── medical-imaging.pdf
│
├── css/
│   └── style.css
│
├── data/
│   ├── categories.json
│   ├── papers.json
│   ├── tags.json
│   └── users.json
│
├── js/
│   ├── activity.js
│   ├── admin-dashboard.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── papers.js
│   ├── reports.js
│   ├── submit-suggestion.js
│   ├── tag-suggestions.js
│   ├── tags.js
│   └── users.js
│
├── pages/
│   ├── add-paper.html
│   ├── admin-dashboard.html
│   ├── dashboard.html
│   ├── paper-details.html
│   ├── papers.html
│   ├── reports.html
│   ├── submit-suggestion.html
│   ├── tag-suggestions.html
│   ├── tags.html
│   └── users.html
│
├── index.html
└── README.md
```

## Main Features

### 1. User Authentication
- Demo login and registration.
- User and Admin roles.
- Role-based navigation.

### 2. Paper Management
- View the paper library.
- Add new academic papers.
- View paper details.
- Manage paper visibility.
- Organize papers by categories and tags.

### 3. Tag Management
- View existing tags.
- Add new tags.
- Organize papers using tags.

### 4. Tag Suggestions
- Submit suggestions for academic papers.
- Attach supporting files.
- Review submitted suggestions.
- Approve or reject suggestions.

### 5. User Management
- View registered users.
- Search for users.
- Manage user roles and statuses.

### 6. Administrative Reports
- User Report.
- Paper Report.
- User Activity Report.
- Categories and Tags Report.

### 7. Activity Tracking
- Record selected system activities.
- Display recorded activities in administrative reports.

## How to Run the Project

1. Download and extract the project folder.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension if it is not already installed.
4. Right-click on `index.html`.
5. Select **Open with Live Server**.
6. Use the application through the browser.

## Demo Accounts

**User Account**

- Email: user@koora.test
- Password: user123

**Admin Account**

- Email: admin@koora.test
- Password: admin123

## Data Storage

The current version uses JSON files as sample data and browser Local Storage for selected user interactions.

Changes saved in Local Storage remain available in the same browser unless its stored data is cleared.

## Project Scope and Limitations

This version is a frontend prototype.

- Authentication is simulated and is not suitable for production security.
- There is no connected backend or PostgreSQL database.
- Selected PDF files are not uploaded to a server.
- Some operations use browser Local Storage instead of a persistent database.
- Real authentication, authorization, and server-side file storage require a future backend implementation.

## Project Status

The frontend prototype includes the main user and administrative pages, paper management, tag management, suggestion handling, user management, and reporting interfaces.
