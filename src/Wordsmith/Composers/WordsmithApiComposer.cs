using Asp.Versioning;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Packaging;
using Umbraco.Cms.Api.Management.OpenApi;
using Umbraco.Cms.Api.Common.OpenApi;
using Wordsmith.Options;
using Wordsmith.Persistence;
using Wordsmith.Services;
using Wordsmith.Services.Grammar;
using Wordsmith.Services.Spelling;

namespace Wordsmith.Composers
{
    public class WordsmithApiComposer : IComposer
    {
        public void Compose(IUmbracoBuilder builder)
        {

            builder.Services.AddSingleton<IOperationIdHandler, CustomOperationHandler>();

            // --- Wordsmith services -------------------------------------------------------

            builder.Services.AddOptions<SpellingOptions>()
                .Bind(builder.Config.GetSection(SpellingOptions.SectionName));

            builder.Services.AddSingleton<IValidateOptions<GrammarProviderOptions>, GrammarProviderOptionsValidator>();
            builder.Services.AddOptions<GrammarProviderOptions>()
                .Bind(builder.Config.GetSection("Wordsmith:GrammarProvider"))
                .ValidateDataAnnotations()
                .ValidateOnStart();

            builder.Services.AddSingleton<ISpellCheckService, HunspellSpellCheckService>();

            builder.Services.AddSingleton<IGrammarProviderSettingsStore, GrammarProviderSettingsStore>();
            builder.Services.AddSingleton<IGrammarProviderSettingsProvider, GrammarProviderSettingsProvider>();

            builder.Services.AddHttpClient<GeminiGrammarCheckClient>();
            builder.Services.AddKeyedSingleton<IGrammarCheckClient>(GrammarProvider.Gemini,
                (sp, _) => sp.GetRequiredService<GeminiGrammarCheckClient>());

            builder.Services.AddHttpClient<OpenAiGrammarCheckClient>();
            builder.Services.AddKeyedSingleton<IGrammarCheckClient>(GrammarProvider.OpenAi,
                (sp, _) => sp.GetRequiredService<OpenAiGrammarCheckClient>());

            builder.Services.AddHttpClient<AnthropicGrammarCheckClient>();
            builder.Services.AddKeyedSingleton<IGrammarCheckClient>(GrammarProvider.Anthropic,
                (sp, _) => sp.GetRequiredService<AnthropicGrammarCheckClient>());

            builder.Services.AddKeyedSingleton<IGrammarCheckClient, NullGrammarCheckClient>(GrammarProvider.None);
            builder.Services.AddSingleton<IGrammarProviderFactory, GrammarProviderFactory>();
            builder.Services.AddSingleton<IGrammarScanRateLimiter, GrammarScanRateLimiter>();

            builder.Services.AddSingleton<ITextPropertyExtractor, TextPropertyExtractor>();
            builder.Services.AddScoped<IContentScanService, ContentScanService>();
            builder.Services.AddSingleton<IScanReportStore, ScanReportStore>();
            builder.Services.AddSingleton<IScanReportExporter, ClosedXmlScanReportExporter>();

            builder.WithCollectionBuilder<PackageMigrationPlanCollectionBuilder>()
                .Add<WordsmithMigrationPlan>();

            builder.Services.Configure<SwaggerGenOptions>(opt =>
            {
                // Related documentation:
                // https://docs.umbraco.com/umbraco-cms/tutorials/creating-a-backoffice-api
                // https://docs.umbraco.com/umbraco-cms/tutorials/creating-a-backoffice-api/adding-a-custom-swagger-document
                // https://docs.umbraco.com/umbraco-cms/tutorials/creating-a-backoffice-api/versioning-your-api
                // https://docs.umbraco.com/umbraco-cms/tutorials/creating-a-backoffice-api/access-policies

                // Configure the Swagger generation options
                // Add in a new Swagger API document solely for our own package that can be browsed via Swagger UI
                // Along with having a generated swagger JSON file that we can use to auto generate a TypeScript client
                opt.SwaggerDoc(Constants.ApiName, new OpenApiInfo
                {
                    Title = "Wordsmith Backoffice API",
                    Version = "1.0",
                    // Contact = new OpenApiContact
                    // {
                    //     Name = "Some Developer",
                    //     Email = "you@company.com",
                    //     Url = new Uri("https://company.com")
                    // }
                });

                // Enable Umbraco authentication for the "Wordsmith" Swagger document
                // PR: https://github.com/umbraco/Umbraco-CMS/pull/15699
                opt.OperationFilter<WordsmithOperationSecurityFilter>();
            });
        }

        public class WordsmithOperationSecurityFilter : BackOfficeSecurityRequirementsOperationFilterBase
        {
            protected override string ApiName => Constants.ApiName;
        }

        // This is used to generate nice operation IDs in our swagger json file
        // So that the gnerated TypeScript client has nice method names and not too verbose
        // https://docs.umbraco.com/umbraco-cms/tutorials/creating-a-backoffice-api/umbraco-schema-and-operation-ids#operation-ids
        public class CustomOperationHandler : OperationIdHandler
        {
            public CustomOperationHandler(IOptions<ApiVersioningOptions> apiVersioningOptions) : base(apiVersioningOptions)
            {
            }

            protected override bool CanHandle(ApiDescription apiDescription, ControllerActionDescriptor controllerActionDescriptor)
            {
                return controllerActionDescriptor.ControllerTypeInfo.Namespace?.StartsWith("Wordsmith.Controllers", comparisonType: StringComparison.InvariantCultureIgnoreCase) is true;
            }

            public override string Handle(ApiDescription apiDescription) => $"{apiDescription.ActionDescriptor.RouteValues["action"]}";
        }
    }
}
