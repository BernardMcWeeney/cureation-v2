# Editing Live in Cureation

Open [EmDash](https://cureation-v2.greenberry.workers.dev/_emdash/admin/) and find **Live** in the sidebar. Most changes start in [Shows](https://cureation-v2.greenberry.workers.dev/_emdash/admin/content/shows).

| Collection | When to use it |
| --- | --- |
| [Shows](https://cureation-v2.greenberry.workers.dev/_emdash/admin/content/shows) | Add one performance, update its details or paste a setlist. Each night at a venue gets a separate show. |
| [Tours](https://cureation-v2.greenberry.workers.dev/_emdash/admin/content/tours) | Create a run of dates once. Select the same tour on each show. |
| [Venues](https://cureation-v2.greenberry.workers.dev/_emdash/admin/content/venues) | Store a venue’s name, city, country and optional details once. Check the city when two venues share a name. |

## Add a show

1. **Check the archive.** In **Shows**, search by date such as `2024-11-01`, city or venue. Check the **Show date** column. The separate **Date** column tracks CMS activity. If the show already exists, edit that entry. Clear your search when switching collections.
2. **Check the venue and tour.** If you need a new one, create and publish it first. Use the existing spelling of the country so the filters and map group it correctly. Leave the tour blank for a one-off show.
3. **Create the show.** In **Shows**, choose **Add New**. Use a title such as `Troxy, London` and enter the date as `2024-11-01`. For a new URL, start the slug with the date, for example `2024-11-01-troxy-london`. Keep existing slugs unchanged so saved links still work.
4. **Select the venue and tour.** Click **Add reference** under each field and search for the right entry. If the venue is uncertain, leave it blank and explain in **Show notes**. A show without a linked venue stays in Shows and is excluded from country totals.
5. **Paste the setlist** using the format below. You can leave it empty until you know the songs. Add any show notes, line-up, support, soundcheck and source links.
6. **Preview and publish.** Choose **Save draft**, then **Preview**. Check the date, links, song order and encores. Choose **Publish now** and confirm. Publishing updates the live archive, tour, venue and song counts without a GitHub push.

## Paste a setlist

Use one song per line. This short example illustrates the format.

```text
Plainsong
Pictures of You
A Forest | Extended ending

[Encore 1]
Lullaby
Just Like Heaven

[Encore 2]
Boys Don't Cry
```

- Leave out numbers. The site numbers the songs automatically, including encores.
- Use square brackets on their own line for each new section, such as `[Set 2]` or `[Encore 1]`.
- Put a note after a vertical bar, for example `Warsong | Live debut`. If you only know part of the list, write `Setlist incomplete` in **Show notes**.
- Use the song title from **Music → Songs** when available. Matches link to the song page. Other titles, including covers, still appear in the setlist.
- Use **Articles** with the **Live** category for reviews, features and reporting. You can link an article to the show’s public URL.

## Examples to check

[The Troxy show](https://cureation-v2.greenberry.workers.dev/setlists/2024-11-01-troxy-london-6b50da2a) has multiple sets. [Wish](https://cureation-v2.greenberry.workers.dev/tours/wish) shows how a tour links to its dates and album. The optional **Associated album slug** on the tour is `wish`, taken from the last part of the album URL. [Wembley Arena](https://cureation-v2.greenberry.workers.dev/venues/wembley-arena-london-united-kingdom) brings together shows from different tours.
