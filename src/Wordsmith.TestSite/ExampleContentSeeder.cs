using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Strings;

namespace Wordsmith.TestSite;

/// <summary>
/// Dev-only seeding: creates a simple "Wordsmith Example Page" document type plus a handful of
/// published example pages containing deliberate spelling and grammar mistakes, so the Wordsmith
/// package's scan/dashboard/workspace-view features have something to check. Idempotent - does
/// nothing if the document type already exists (e.g. on a second run).
/// </summary>
public class ExampleContentSeederComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        builder.AddNotificationHandler<UmbracoApplicationStartedNotification, ExampleContentSeeder>();
    }
}

public class ExampleContentSeeder : INotificationHandler<UmbracoApplicationStartedNotification>
{
    private const string DocTypeAlias = "wordsmithExamplePage";

    private readonly IContentTypeService _contentTypeService;
    private readonly IContentService _contentService;
    private readonly IShortStringHelper _shortStringHelper;

    public ExampleContentSeeder(
        IContentTypeService contentTypeService,
        IContentService contentService,
        IShortStringHelper shortStringHelper)
    {
        _contentTypeService = contentTypeService;
        _contentService = contentService;
        _shortStringHelper = shortStringHelper;
    }

    public void Handle(UmbracoApplicationStartedNotification notification)
    {
        if (_contentTypeService.Get(DocTypeAlias) is not null)
        {
            return;
        }

        IContentType docType = CreateDocumentType();
        _contentTypeService.Save(docType);

        foreach ((string title, string body) in ExamplePages())
        {
            IContent content = _contentService.Create(title, -1, DocTypeAlias);
            content.SetValue("title", title);
            content.SetValue("bodyText", body);
            _contentService.Save(content);
            _contentService.Publish(content, ["*"], -1);
        }
    }

    private IContentType CreateDocumentType()
    {
        var docType = new ContentType(_shortStringHelper, -1)
        {
            Alias = DocTypeAlias,
            Name = "Wordsmith Example Page",
            Icon = "icon-document",
            AllowedAsRoot = true,
            IsElement = false,
        };

        docType.AddPropertyGroup("Content", "Content");

        docType.AddPropertyType(new PropertyType(_shortStringHelper, "Umbraco.TextBox", ValueStorageType.Nvarchar, "title")
        {
            Name = "Title",
            Mandatory = false,
        }, "Content");

        docType.AddPropertyType(new PropertyType(_shortStringHelper, "Umbraco.RichText", ValueStorageType.Ntext, "bodyText")
        {
            Name = "Body Text",
            Mandatory = false,
        }, "Content");

        docType.AllowedContentTypes = [new ContentTypeSort(docType.Key, 0, docType.Alias)];

        return docType;
    }

    private static IEnumerable<(string Title, string Body)> ExamplePages() =>
    [
        (
            "About Us",
            "<p>Welcome too our compnay. We have been providing excelent servcie to our customers " +
            "for over twenty years, and we take alot of pride in what we do.</p>" +
            "<p>Me and my team is dedicated to helping you succeed. If you was to ask any of our " +
            "clients, they would tell you the same thing: we always goes above and beyond.</p>"
        ),
        (
            "Our Services",
            "<p>We offer a wide range of services, including consultancy, design, and developement. " +
            "Each of our services are tailored to meet the unique needs of every client.</p>" +
            "<p>Their are many reasons to choose us over our competitors, not the least of which " +
            "is our commitment to quality and our attention to detail.</p>"
        ),
        (
            "Contact",
            "<p>If you have any questions, feel free to contact us anytime. Our team don't take " +
            "long to respond, and we always try to answer as quick as possible.</p>" +
            "<p>You can also visit our office, which is conveniantly located in the city centre, " +
            "close too public transport and parking facilties.</p>"
        ),
        (
            "Careers",
            "<p>We are currently looking for talented individuals to join our growing team. Whether " +
            "your an experienced professional or just starting out, we would love to here from you.</p>" +
            "<p>Their is no better place to build your career then here, where every employee's " +
            "opinion matter and creativity are encouraged.</p>"
        ),
    ];
}
