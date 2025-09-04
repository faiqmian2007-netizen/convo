# Professional Messaging Server

## Overview

This is a professional SMS/messaging server application designed for continuous group messaging through Facebook Messenger. The system allows users to create messaging servers that can automatically send messages to Facebook groups at specified intervals. It features a React frontend for server management and a Node.js backend with real-time capabilities using Socket.IO.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18+ with Material-UI (MUI) for the user interface
- **Routing**: React Router DOM for client-side navigation
- **State Management**: Local React state with hooks
- **Real-time Communication**: Socket.IO client for live updates and console logs
- **HTTP Client**: Axios for API communication
- **Authentication**: JWT token stored in localStorage

### Backend Architecture
- **Framework**: Express.js server with HTTP and Socket.IO support
- **Authentication**: JWT-based authentication with bcrypt password hashing
- **File Storage**: JSON files for user and server data persistence
- **Message Processing**: Bull queue system for background job processing
- **Security**: Helmet for security headers, CORS for cross-origin requests, rate limiting
- **Logging**: Winston logger for structured logging
- **Real-time Features**: Socket.IO for live console output and notifications

### Data Storage
- **Primary Storage**: File-based JSON storage for users and servers
- **Session Management**: JWT tokens for stateless authentication
- **File Uploads**: Multer for handling message file uploads
- **Queue Storage**: Redis for Bull queue persistence

### Message Processing System
- **Queue Management**: Bull queue system for processing messaging jobs
- **Facebook Integration**: ws3-fca library for Facebook Messenger API interaction
- **Scheduling**: Configurable message sending speed (messages per minute)
- **Cookie Security**: AES-256-GCM encryption for Facebook authentication cookies

### Security Features
- **Input Validation**: Joi schema validation for API endpoints
- **Password Security**: bcrypt hashing with salt rounds
- **Cookie Encryption**: Secure storage of Facebook authentication data
- **Rate Limiting**: Express rate limiting to prevent abuse
- **CORS Configuration**: Controlled cross-origin resource sharing

## External Dependencies

### Core Dependencies
- **Express**: Web framework for the backend API
- **React**: Frontend library for user interface
- **Socket.IO**: Real-time bidirectional communication
- **Material-UI**: React component library for UI design
- **Bull**: Redis-based queue system for job processing

### Authentication & Security
- **jsonwebtoken**: JWT token generation and verification
- **bcryptjs**: Password hashing and comparison
- **helmet**: Security middleware for Express
- **cors**: Cross-origin resource sharing middleware
- **express-rate-limit**: Rate limiting middleware

### Facebook Integration
- **ws3-fca**: Facebook Chat API for sending messages to groups
- **delay**: Utility for timing message sending intervals

### Data Management
- **fs-extra**: Enhanced file system operations
- **multer**: File upload handling middleware
- **redis**: Redis client for queue storage

### Development Tools
- **winston**: Logging framework
- **dotenv**: Environment variable management
- **concurrently**: Run multiple npm scripts simultaneously
- **nodemon**: Development server with auto-restart

### Infrastructure Requirements
- **Redis Server**: Required for Bull queue system and job persistence
- **File System**: Local storage for JSON data files and uploaded message files
- **Facebook Account**: Valid Facebook credentials for messenger integration