# AI Content Platform

A comprehensive AI-powered content platform that transforms PDF documents into newsletters, podcasts, and blogs using Next.js 14. Built with enterprise-grade architecture supporting multi-tenant deployments, AI orchestration, and real-time collaboration features.

## 🏗️ Architecture

This is a Turborepo monorepo with the following structure:

### 📁 Root Configuration
- **Turborepo Setup**: Build orchestration, shared tooling, and workspace management
- **Shared Config**: TypeScript, ESLint, Prettier, and build optimization settings
- **Development Scripts**: Unified commands for development, building, and deployment

### 🚀 Applications

#### `apps/web`
Next.js 14 main application with App Router architecture.
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS with custom design system
- **Features**: Server-side rendering, API routes, and optimized performance

### 📦 Packages

#### `@ai-content-platform/ai-orchestration`
AI provider management, model selection, and prompt optimization.
- **Multi-Provider Support**: OpenAI, Anthropic, Google, Azure
- **Model Management**: Context length, pricing, and capability tracking
- **Error Handling**: Retry logic and provider fallbacks
- **Cost Optimization**: Token usage tracking and cost calculation

#### `@ai-content-platform/pdf-processing`
Document parsing, OCR, and content extraction.
- **PDF Processing**: Text extraction, layout analysis
- **OCR Integration**: Image text recognition
- **Format Support**: Multiple document formats (PDF, DOCX, images)
- **Content Cleaning**: Noise reduction and structure preservation

#### `@ai-content-platform/content-generation`
Multi-format content creation (newsletters, podcasts, blogs).
- **Content Types**: Newsletter, podcast script, blog post generation
- **Template System**: Customizable output formats
- **Quality Control**: Content validation and enhancement
- **Multi-language Support**: International content generation

#### `@ai-content-platform/ui`
shadcn/ui components with enterprise theming.
- **Component Library**: Reusable UI components
- **Design System**: Consistent styling and theming
- **Accessibility**: WCAG compliant components
- **Customization**: Theme variables and component variants

#### `@ai-content-platform/database`
Database schemas, migrations, and query builders.
- **ORM**: Prisma with PostgreSQL
- **Schema Management**: Type-safe database operations
- **Migrations**: Version-controlled database changes
- **Multi-tenancy**: Tenant isolation and data segregation

#### `@ai-content-platform/auth`
Authentication and authorization utilities.
- **Provider Support**: OAuth, SAML, custom authentication
- **Session Management**: Secure token handling
- **Role-based Access**: Granular permission system
- **Multi-tenant Auth**: Organization and user management

#### `@ai-content-platform/utils`
Shared utilities and helper functions.
- **Common Functions**: String manipulation, validation, formatting
- **Type Guards**: Runtime type checking
- **Constants**: Application-wide constants and enums
- **Error Handling**: Standardized error types and messages

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- pnpm 8.10.0+
- PostgreSQL (for database package)

### Installation

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Initialize database** (if using database package)
   ```bash
   pnpm run db:generate
   pnpm run db:migrate
   ```

4. **Start development server**
   ```bash
   pnpm run dev
   ```

## 📋 Development Scripts

### Root Level
- `pnpm run dev` - Start all applications in development mode
- `pnpm run build` - Build all packages and applications
- `pnpm run lint` - Run ESLint across all packages
- `pnpm run format` - Format code with Prettier
- `pnpm run clean` - Clean all build artifacts and dependencies

### Database Operations
- `pnpm run db:generate` - Generate Prisma client
- `pnpm run db:migrate` - Run database migrations
- `pnpm run db:push` - Push schema changes to database
- `pnpm run db:seed` - Seed database with initial data

## 🏢 Enterprise Features

### Multi-tenancy
- Organization-based data isolation
- Tenant-specific configurations
- Cross-tenant analytics and reporting

### AI Orchestration
- Provider abstraction and failover
- Cost optimization and usage tracking
- Model selection and prompt engineering
- Real-time streaming responses

### Real-time Collaboration
- WebSocket-based live updates
- Operational transforms for conflict resolution
- Presence indicators and user cursors

### Security
- End-to-end encryption for sensitive data
- SOC 2 compliant authentication
- Audit logging and compliance reporting

## 🔧 Configuration

### Environment Variables
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ai_content_platform

# AI Providers
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key

# Authentication
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=http://localhost:3000

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Turborepo Configuration
- **Build Optimization**: Incremental builds with remote caching
- **Package Isolation**: Clear dependency boundaries
- **Shared Tooling**: Consistent development experience
- **CI/CD Integration**: Optimized for continuous deployment

## 📚 Package Dependencies

```
apps/web
├── @ai-content-platform/ui
├── @ai-content-platform/auth
├── @ai-content-platform/database
└── @ai-content-platform/utils

packages/ai-orchestration
└── @ai-content-platform/utils

packages/pdf-processing
└── @ai-content-platform/utils

packages/content-generation
├── @ai-content-platform/ai-orchestration
├── @ai-content-platform/pdf-processing
└── @ai-content-platform/utils

packages/ui
└── @ai-content-platform/utils

packages/database
└── @ai-content-platform/utils

packages/auth
├── @ai-content-platform/database
└── @ai-content-platform/utils
```

## 🤝 Contributing

1. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```

2. **Make your changes** following the established patterns

3. **Run tests and linting**
   ```bash
   pnpm run lint
   pnpm run type-check
   ```

4. **Build all packages**
   ```bash
   pnpm run build
   ```

5. **Submit a pull request**

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the project repository.