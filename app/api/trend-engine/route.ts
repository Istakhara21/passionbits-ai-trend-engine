import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    
    const { searchQuery, minRatio } = await req.json();
    const formattedQuery = encodeURIComponent(searchQuery || 'UGC business product');
    const ratioLimit = parseInt(minRatio) || 100;
    
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&q=${formattedQuery}&maxResults=25&key=${apiKey}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();
    
    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
    const channelIds = searchData.items.map((item: any) => item.snippet.channelId).join(',');
    
    const videoStatsUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoIds}&key=${apiKey}`;
    const channelStatsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelIds}&key=${apiKey}`;
    
    const [videoRes, channelRes] = await Promise.all([fetch(videoStatsUrl), fetch(channelStatsUrl)]);
    const videoData = await videoRes.json();
    const channelData = await channelRes.json();
    
    const winners = [];
    for (let i = 0; i < videoData.items.length; i++) {
      const views = parseInt(videoData.items[i].statistics.viewCount || '0');
      const subs = parseInt(channelData.items[i]?.statistics.subscriberCount || '0');
      const videoId = videoData.items[i].id;
      
      if (views >= 100000 && subs > 0 && (views / subs) > ratioLimit) {
        winners.push({
          id: videoId,
          title: searchData.items[i].snippet.title,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          views: views,
          subs: subs,
          ratio: Math.round(views / subs)
        });
      }
    }

    const topTrends = winners.slice(0, 5);
    if (topTrends.length === 0) {
      return NextResponse.json({ error: `No trends found for "${searchQuery}" with >${ratioLimit} ratio and 100k+ views.` }, { status: 404 });
    }

    const trendDataString = topTrends.map((v, i) => `Trend ${i+1}: Title: ${v.title} | Ratio: ${v.ratio}`).join('\n');

    const prompt = `You are an expert B2B content strategist for PassionBits. Write a blog post for professional brands (SaaS, B2B, Tech) about current YouTube/TikTok trends. Adopt a confident, direct, and professional tone. Do not use generic marketing fluff.
    
    Here are the trending videos:
    ${trendDataString}

    Return ONLY valid JSON in this exact format:
    {
      "blog_title": "Catchy, professional blog title mentioning the niche and month/year",
      "author": "PassionBits AI",
      "date": "July 15, 2026",
      "intro": "2-3 sentences setting the context for why professional brands need to pay attention to these trends right now.",
      "trends": [
        {
          "name": "A short, catchy name for the trend",
          "description": "A paragraph explaining the vibe and energy of the trend.",
          "how_to_hop_on": "Direct, actionable advice on how a professional brand can use this trend.",
          "best_for": "Comma-separated list of specific B2B/SaaS industries"
        }
      ],
      "conclusion": "A 2-sentence wrap-up paragraph about PassionBits helping professional brands build content frameworks."
    }`;

    const aiRes = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
    const aiText = await aiRes.text();
    
    const cleanJson = aiText.replace(/```json/g, '').replace(/```/g, '');
    const blogPost = JSON.parse(cleanJson);

    const finalBlog = {
      ...blogPost,
      trends: topTrends.map((trend, i) => ({
        ...trend,
        name: blogPost.trends[i]?.name || "Trend",
        description: blogPost.trends[i]?.description || "",
        how_to_hop_on: blogPost.trends[i]?.how_to_hop_on || "",
        best_for: blogPost.trends[i]?.best_for || ""
      }))
    };

    return NextResponse.json(finalBlog);

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate trends" }, { status: 500 });
  }
}