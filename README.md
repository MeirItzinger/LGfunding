# LG Funding AI

AI-powered Merchant Cash Advance (MCA) underwriting platform. Ingest deals from inbound email, extract and analyze bank statements, and generate structured underwriting decisions using OpenAI.

![LG Funding AI Dashboard](https://via.placeholder.com/800x400?text=LG+Funding+AI+Dashboard)

## Features

- 📧 **Inbound Email Processing**: Accept deal applications via Mailgun webhook
- 📄 **PDF Bank Statement Analysis**: Extract text and compute underwriting heuristics
- 🤖 **AI-Powered Underwriting**: Generate structured decisions using OpenAI GPT-4
- 📊 **Clean Dashboard**: View deals, PDF attachments, and analysis results
- 🔄 **Re-run Analysis**: Re-process deals with updated AI analysis

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, TailwindCSS
- **UI Components**: shadcn/ui (Radix primitives)
- **Database**: PostgreSQL (Neon) with Prisma ORM
- **PDF Processing**: pdf-parse (text extraction), react-pdf (viewing)
- **Email Parsing**: Busboy (multipart/form-data)
- **AI**: OpenAI GPT-4

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database (recommend [Neon](https://neon.tech) for serverless)
- OpenAI API key
- Mailgun account (for inbound email)

### Local Setup

1. **Clone and install dependencies**
   ```bash
   cd lgfundingai
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"
   OPENAI_API_KEY="sk-..."
   MAILGUN_WEBHOOK_SIGNING_KEY=""  # Optional
   APP_BASE_URL="http://localhost:3000"
   ```

3. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open the app**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

6. **Test with simulated deal**
   
   Click "Simulate Inbound" to create a demo deal with a sample bank statement.

## Neon Database Setup

1. Create a free account at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string from the dashboard
4. Paste it as `DATABASE_URL` in your `.env` file

## Mailgun Inbound Email Setup

### 1. Configure Mailgun Route

1. Go to Mailgun Dashboard → Receiving → Create Route
2. Set expression type: "Match Recipient"
3. Recipient: `deals@your-domain.mailgun.org` (or your custom domain)
4. Forward: `https://your-app.vercel.app/api/mailgun/inbound`
5. Priority: 10

### 2. Expose Local Webhook (Development)

Use ngrok to expose your local server:

```bash
ngrok http 3000
```

Update the Mailgun route to forward to your ngrok URL:
```
https://abc123.ngrok.io/api/mailgun/inbound
```

### 3. Test Email

Send an email with PDF attachments to your configured address:
```
To: deals@your-domain.mailgun.org
Subject: MCA Application - Test Business
Attachment: bank-statement.pdf
```

## Vercel Deployment

1. **Connect to GitHub**
   
   Push your code to GitHub and import the project in Vercel.

2. **Configure Environment Variables**
   
   In Vercel project settings, add:
   - `DATABASE_URL`
   - `OPENAI_API_KEY`
   - `MAILGUN_WEBHOOK_SIGNING_KEY` (optional)
   - `APP_BASE_URL` (your Vercel URL)

3. **Deploy**
   
   Vercel will automatically run `prisma generate` via the build command.
   
   For database migrations on production:
   ```bash
   npx prisma migrate deploy
   ```

## API Routes

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/mailgun/inbound` | POST | Receive inbound emails from Mailgun |
| `/api/deals` | GET | List all deals with pagination |
| `/api/deals/[id]` | GET | Get deal details |
| `/api/deals/[id]/rerun` | POST | Re-run underwriting analysis |
| `/api/deals/[id]/attachment/[attachmentId]/pdf` | GET | Stream PDF attachment |
| `/api/deals/simulate` | POST | Create demo deal for testing |

## Underwriting Criteria

The AI analyzes bank statements using these criteria:

### Positive Signals
- Consistent operating deposits (not transfers)
- Limited NSFs/overdrafts
- Few negative-balance days
- Cash flow supporting daily/weekly payments
- No heavy stacking (existing MCA positions)

### Risk Signals
- Frequent NSFs/overdrafts
- Many negative balance days
- Declining deposits trend
- Heavy existing MCA debits
- Suspected non-true deposits

### Decision Matrix
- **APPROVE**: Strong metrics, limited risks
- **DECLINE**: Major red flags present
- **REVIEW**: Incomplete data or mixed signals

## Troubleshooting

### Mailgun webhook not receiving emails
1. Check Mailgun route is active
2. Verify the webhook URL is correct
3. Check Mailgun logs for delivery attempts
4. Ensure DNS is properly configured for your domain

### PDF text extraction returns empty
- The PDF may be scanned/image-based
- Analysis will proceed with LOW confidence
- Consider OCR integration for production use

### OpenAI errors
- Verify `OPENAI_API_KEY` is set correctly
- Check API quota/billing status
- Review error messages in server logs

### Database connection issues
- Verify `DATABASE_URL` format
- Ensure `?sslmode=require` is included for Neon
- Check database is not in sleep mode

## Project Structure

```
lgfundingai/
├── prisma/
│   └── schema.prisma       # Database schema
├── src/
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── deals/          # UI pages
│   │   └── layout.tsx      # Root layout
│   ├── components/
│   │   ├── ui/             # shadcn components
│   │   ├── pdf-viewer.tsx  # PDF viewer component
│   │   └── ...
│   └── lib/
│       ├── db.ts           # Prisma client
│       ├── pdf.ts          # PDF text extraction
│       ├── heuristics.ts   # Underwriting heuristics
│       ├── openai.ts       # OpenAI integration
│       ├── mailgun.ts      # Email parsing
│       └── processing.ts   # Deal processing pipeline
├── .env.example
├── package.json
└── README.md
```

## License

MIT

## Support

For issues and feature requests, please open a GitHub issue.
