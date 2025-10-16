# Azure OpenAI Configuration

This project uses Azure OpenAI for interpreting product tax information before saving to the database.

## Required Environment Variables

Add the following environment variables to your Vercel project:

### Azure OpenAI Configuration

\`\`\`bash
AZURE_OPENAI_API_KEY=<your-azure-openai-api-key>
AZURE_OPENAI_ENDPOINT=https://coral-m1t7hfr3-eastus2.openai.azure.com/
AZURE_OPENAI_API_VERSION=2024-12-01-preview
\`\`\`

## How to Get These Values

1. **AZURE_OPENAI_API_KEY**: Your Azure OpenAI subscription key
   - Found in Azure Portal → Your OpenAI Resource → Keys and Endpoint

2. **AZURE_OPENAI_ENDPOINT**: Your Azure OpenAI endpoint URL
   - Found in Azure Portal → Your OpenAI Resource → Keys and Endpoint
   - Example: `https://coral-m1t7hfr3-eastus2.openai.azure.com/`
   - **Important**: The resource name (e.g., `coral-m1t7hfr3-eastus2`) is automatically extracted from this URL

3. **AZURE_OPENAI_API_VERSION**: API version (optional, defaults to `2024-12-01-preview`)
   - Current version: `2024-12-01-preview`

## Deployment Configuration

The application uses the `gpt-4o` deployment for text interpretation. Make sure this deployment exists in your Azure OpenAI resource.

## Adding to v0

1. Click on the **Vars** section in the in-chat sidebar
2. Add each environment variable with its corresponding value:
   - `AZURE_OPENAI_API_KEY`: Your API key from Azure Portal
   - `AZURE_OPENAI_ENDPOINT`: Your full endpoint URL (must include `https://` and trailing `/`)
   - `AZURE_OPENAI_API_VERSION`: `2024-12-01-preview` (or your preferred version)
3. The application will automatically extract the resource name from the endpoint

## Troubleshooting

- **Resource name error**: Ensure your `AZURE_OPENAI_ENDPOINT` follows the format `https://your-resource-name.openai.azure.com/`
- **Authentication error**: Verify your `AZURE_OPENAI_API_KEY` is correct
- **Deployment not found**: Ensure the `gpt-4o` deployment exists in your Azure OpenAI resource
