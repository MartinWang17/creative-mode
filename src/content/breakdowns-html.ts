// Markup for the breakdowns page, ported from the approved preview. Plain HTML so it matches the preview exactly.
// Styles: src/app/landing.css. Motion: src/components/LandingFx.tsx.
export const breakdownsHtml = `<div class="wrap topbar">
  <a class="home" href="/"><span class="c">CREATIVE</span> <span class="m">MODE</span></a>
  <span class="tb-right"><a class="pricing label" href="#pricing" data-scroll>Pricing</a><a class="login label" href="/login">Log in</a></span>
</div>

<section class="cbhero">
  <div class="wrap">
    <div class="grid">
      <div>
        <span class="cb" id="cb" aria-label="Creator Breakdowns">
          <span class="creator">Creator</span>
          <span class="bd" id="bd" aria-hidden="true"></span>
        </span>
        <p class="label tagline" style="margin-top:14px">A weekly membership · 4 breakdowns a month</p>
        <h1>Turn any viral video into <em>your next Reel.</em></h1>
        <p class="subline">&hellip;without copying it and watching it flop.</p>
        <p class="lead">Every week you get an in-depth breakdown that tells you <b>EXACTLY</b> what to post, why it's working right now, and how to make it work in your niche. So you're never copying. You're using what worked and <b>making it your own.</b></p>
        <div class="cta">
          <!--open--><a class="pill solid plain" href="#pricing" data-scroll><span class="sq"></span><span>Join now</span><span aria-hidden="true">→</span></a>
          <span class="ends">30-day guarantee</span><!--/open-->
          <!--closed--><a class="pill solid plain" href="#waitlist" data-scroll><span class="sq"></span><span>Join the waitlist</span><span aria-hidden="true">→</span></a>
          <span class="ends">Until the next launch</span><!--/closed-->
        </div>
      </div>
      <div class="side">
      <aside class="cred" aria-label="Who's behind this">
        <div class="who"><span class="label eyebrow">Built by Martin Wang</span><a href="https://www.instagram.com/martinwang.mp4/" target="_blank" rel="noreferrer">@martinwang.mp4</a></div>
        <div class="st">
          <div><b>302K</b><small>followers in 30 days (Oct 31 to Nov 29)</small></div>
          <div><b>8 / 11</b><small>Reels went viral on a brand-new account</small></div>
          <div><b>200M</b><small>views on my own videos, 700M across my own videos and the clients I&rsquo;ve helped</small></div>
        </div>
        <p class="q">Everything I know about growing on Instagram came from breaking down other creators, not from a course. This is that process, done for you every week.</p>
      </aside>
        <!--open--><div class="doors" role="note"><span class="label">Doors close</span><b>Sun Dec 13 · 11:59pm ET</b><span class="sub">After that, nobody can join until the next launch. And I don't know when that is yet lol.</span></div><!--/open-->
        <!--closed--><div class="doors shut" role="note"><span class="label">Doors are closed</span><b>Closed Dec 13</b><span class="sub">Nobody can join until the next launch. And I don't know when that is yet lol.</span></div><!--/closed-->
      </div>
    </div>
  </div>
</section>
%%VIDEO%%
<section class="band story">
  <div class="wrap">
    <div class="pains">
      <p class="label eyebrow">Sound familiar?</p>
      <div class="pain-list">
        <p>You&rsquo;re stuck at <em>200 views.</em></p>
        <p>You&rsquo;re posting every day and <em>still in a plateau.</em></p>
        <p>You don&rsquo;t know <em>what to post.</em></p>
      </div>
      <p class="pain-note">Those came up again and again when 200+ of my followers told me their top questions. I&rsquo;ve been there too.</p>
    </div>
    <p class="label eyebrow">Why this exists</p>
    <div class="story-copy">
      <div class="say">
      <p class="big-line">I spent $5,000 on courses learning hooks, storytelling and filming. I was still stuck at 2,000 views.</p>
      <p class="big-line">Those skills make you <em>competitive.</em> They don't make you go <em>viral.</em></p>
      </div>
      <div class="tell">
      <p>What does? Spotting the patterns that are working <b>right now</b> and breaking them down.</p>
      <p class="win">Once I started doing that, I gained <em>302K followers in 30 days.</em></p>
      <p class="pull">Creator Breakdowns finds those patterns, shows you why they work, and gives you the step by step to use them in your niche.</p>
      </div>
    </div>
  </div>
</section>
<section class="scene" id="scene-promise" data-label="The promise">
  <div class="stick">
    <div class="wrap">
      <p class="step label"></p>
      <div class="lines" aria-live="polite"></div>
    </div>
    <p class="hint label">Scroll</p>
  </div>
</section>

<section class="spillband" aria-label="Every week">
  <div class="wrap">
    <div class="spill" id="spill">
      <div class="spill-pill" id="spill-pill"><div class="spill-in"><p>A <b>different niche, a different style and a different strategy every single week.</b> You get the numbers, the outlier Reels, the hook pattern behind most of their views, and the AI Script Button so you can turn it into your own Reel that night. No course, no theory: what's working right now, and why.</p></div></div>
    </div>
  </div>
</section>

<section class="band proof">
  <div class="wrap">
    <p class="label eyebrow">Proof</p>
    <h2 class="big">Patterns from other niches, applied to my own account.</h2>
    <p class="lead">I broke down creators in completely different niches from mine, pulled out the patterns behind their best Reels, and put my own story into them. This is my Instagram dashboard for <b style="color:var(--chalk);font-weight:500">the 30 days from October 31 to November 29</b>.</p>
    <div class="ba one">
      <figure class="shot after"><img src="/landing/proof-30-days.jpg" alt="Martin Wang's Instagram dashboard, Oct 31 to Nov 29: 16,562,711 views, 482,504 followers, +302,710 net followers" width="1306" height="1180"><figcaption class="tag label">30 days · Oct 31 to Nov 29 · +302,710 followers</figcaption></figure>
    </div>
    <div class="stats">
      <div class="stat"><b>+302K</b><small>followers in 30 days</small></div>
      <div class="stat"><b>16.5M</b><small>views in those same 30 days</small></div>
      <div class="stat"><b>0</b><small>courses. Just patterns from other niches</small></div>
    </div>
    <div class="student">
      <p class="label eyebrow">Not just me</p>
      <h3>Lukas usually got around 2K views. Then he used the method.</h3>
      <p class="lead">His first Reel built on a pattern from a breakdown hit 886K views. A few days later, the same pattern did it again: 1.1M. <b>Not luck. Twice in a row.</b></p>
      <img src="/landing/lukas-results.jpg" alt="Lukas's usual Reels at around 2K views, then two Reels at 886K and 1.1M views" width="1500" height="1005" loading="lazy">
    </div>
    %%CTA%%
  </div>
</section>

<section class="band lana">
  <div class="wrap">
    <p class="label eyebrow">A free sample</p>
    <h2 class="big">Here&rsquo;s ONE pattern from ONE breakdown.</h2>
    <p class="lead"><b class="q">&ldquo;Single dude, never had a girlfriend, working a 9-5.&rdquo;</b> This kind of hook is making average people go insanely viral. My Trial Reel with it hit <b>1.1M views</b> and got me <b>28K followers</b>. Lukas went from around 2K views to <b>886K</b>, then <b>1.1M</b>.</p>
    <div class="myreel">
      <figure class="shot after reel"><img src="/landing/sample-reel.jpg" alt="Martin's Reel: POV you're a delusional 20-year-old dropout living in a basement with your girlfriend of 4.5 years, so this is how you spend your Friday night. 1.1M views" width="720" height="1198" loading="lazy"><figcaption class="tag label">My Reel · 1.1M views</figcaption></figure>
      <div class="gain"><img src="/landing/sample-follows.jpg" alt="Instagram insights for this Reel: 28,584 follows" width="659" height="271" loading="lazy"><p>That&rsquo;s the follows from this <b>one Reel</b>. Four labels, one ordinary Friday night.</p></div>
    </div>
    <p class="label howto">How to do it in 4 steps</p>
    <div class="steps4">
      <div class="s4"><span class="k">1</span><h3>List your labels</h3><p>Write down about 10 labels people would put on you. Single, sober, child-free, lives in a basement. Ask your friends and family too. Your best friend and your mom will say very different things.</p></div>
      <div class="s4"><span class="k">2</span><h3>Stack the judgy ones</h3><p>Pick the 3 or 4 most unique to you. Bonus points if people might judge you for them. Stack them, like &ldquo;dropout, living in a basement, girlfriend of 4.5 years.&rdquo;</p></div>
      <div class="s4"><span class="k">3</span><h3>Show the opposite</h3><p><b>The most important part.</b> Show your day as the OPPOSITE of what people expect. Lukas&rsquo;s labels sound kinda sad. But when you watch, he&rsquo;s actually happy, living a cozy, comfortable life.</p></div>
      <div class="s4"><span class="k">4</span><h3>Keep it ordinary</h3><p>Skip big holidays like Christmas. Use a Friday night, a Sunday reset, a lunch break. Then spam it in Trial Reels.</p></div>
    </div>
    <div class="howknow">
      <p class="label">How do I know? Is this just &ldquo;trust me bro&rdquo;?</p>
      <p>Nuh uh. I spent 12 hours breaking down every Reel from Lana, who grew to <b>253K followers in just 68 posts</b>. One video can just be lucky. But this showed up across all of them, and her holiday videos did way worse.</p>
    </div>
    <p class="oneline">This is one pattern. <em>You get one like this every week.</em></p>
    <p class="lead small">I don&rsquo;t guess. I do the studying and show you what&rsquo;s working, from a new creator every week, with the steps to make it yours.</p>
    %%CTA%%
  </div>
</section>

<section class="band peek">
  <div class="wrap">
    <p class="label eyebrow">Peek inside</p>
    <h2 class="big">This is what a breakdown looks like.</h2>
    <p class="lead">Every breakdown looks like this. The numbers, the charts, and the patterns nobody else noticed. These 4 pages are from a real one.</p>
    <div class="pages">
      <figure class="page"><img src="/landing/peek-01.jpg" alt="1 · What matters most (page from a real breakdown)" width="1140" height="855" loading="lazy"><figcaption class="label">1 · What matters most</figcaption></figure>
      <figure class="page"><img src="/landing/peek-02.jpg" alt="2 · The turn: one video split the account (page from a real breakdown)" width="1140" height="855" loading="lazy"><figcaption class="label">2 · The turn: one video split the account</figcaption></figure>
      <figure class="page"><img src="/landing/peek-03.jpg" alt="3 · The hook (page from a real breakdown)" width="1140" height="855" loading="lazy"><figcaption class="label">3 · The hook</figcaption></figure>
      <figure class="page"><img src="/landing/peek-04.jpg" alt="4 · Subtle pattern 1: a virtue plus mischief (page from a real breakdown)" width="1140" height="855" loading="lazy"><figcaption class="label">4 · Subtle pattern 1: a virtue plus mischief</figcaption></figure>
    </div>
    <p class="swipe-hint">Swipe to see more →</p>
    <p class="note">Every breakdown also covers the creator&rsquo;s best format in one line, how to apply it to your niche, the AI Script Button, and every Reel in a sortable table.</p>
    %%CTA%%
  </div>
</section>
<section class="band flopped">
  <div class="wrap">
    <p class="label eyebrow">But I already tried that</p>
    <h2 class="big">Tried copying viral videos and they flopped?</h2>
    <div class="flop-copy">
      <p class="big-line">It&rsquo;s not your fault. You copied <em>ONE</em> video.</p>
      <p class="one-video">One viral video can be luck. Good timing, a trend, a lucky push from the algorithm. When you copy it, you&rsquo;re guessing which part made it blow up. Most of the time you copy the wrong part, and it flops.</p>
      <div class="flop-vs">
        <div class="vs-card vs-no">
          <p class="label">What most people do</p>
          <ol><li>Find one viral video</li><li>Copy it</li><li>It flops</li><li>Wonder what went wrong</li></ol>
        </div>
        <div class="vs-card vs-yes">
          <p class="label">What Creator Breakdowns does</p>
          <ol><li>I go through <b>up to 100 Reels</b> from one creator</li><li>I find the pattern that goes viral <b>again and again</b></li><li>I explain <b>why</b> it works, in plain English</li><li>I show you <b>exactly how</b> to use it in your niche</li></ol>
        </div>
      </div>
      <p class="big-line flop-end">Once can be luck. Over and over is a pattern. <em>That&rsquo;s the thing to copy.</em></p>
      <p class="one-video flop-note">Doing this yourself takes 12+ hours a week. I do it for you, every week.</p>
    </div>
    %%CTA%%
  </div>
</section>
<section class="band">
  <div class="wrap">
    <p class="label eyebrow">Straight up</p>
    <h2 class="big">What this is. What this isn't.</h2>
    <div class="notis">
      <div class="ni"><p class="n">This is NOT teaching you about branding.</p><p class="y">This IS teaching you how to take any viral format or concept that's working for someone else and make it go viral for you. That's how you get lots of attention for your brand.</p></div>
      <div class="ni"><p class="n">This is NOT a course teaching you how to write hooks and storytelling.</p><p class="y">This IS giving you the step by step process behind how to make each viral concept your own, and the underlying psychology of why it went viral.</p></div>
      <div class="ni"><p class="n">This is NOT promising you money.</p><p class="y">This IS showing you exactly how I've been able to go viral 8 out of 11 times on a new account and grow 302K followers in 30 days.</p></div>
      <div class="ni"><p class="n">This is NOT an “easy way out”.</p><p class="y">This DOES take some work, but it really works. I was stuck at a plateau for 6 months. Then I started doing this, and for the same 1 hour a day of effort I grew 302K followers in 30 days.</p></div>
      <div class="ni"><p class="n">This is NOT about editing or gear.</p><p class="y">This IS strategy: what to post and why it works. Your phone is enough.</p></div>
      <div class="ni"><p class="n">This is NOT about brand deals or monetization.</p><p class="y">This IS about the part that comes before all of that: knowing what to post so people actually watch, share and follow.</p></div>
      <div class="ni"><p class="n">This is NOT 1:1 coaching.</p><p class="y">This IS a weekly breakdown you read on your own time, with the step by step to use it that night.</p></div>
    </div>
    %%CTA%%
  </div>
</section>

<section class="band fb">
  <div class="wrap">
    <p class="label eyebrow">From the free breakdown</p>
    <h2 class="big">I gave one breakdown away for free. Here&rsquo;s what people said.</h2>
    <p class="lead">These are real DMs about the free one. Members get a new breakdown every week.</p>
    <img class="dm-wide" src="/landing/fb-03.jpg" alt="DM: the AI prompt template made scripting so easy, creating this Reel took me under an hour" width="1300" height="206" loading="lazy">
    <div class="dms">
      <p class="dm">thanks for making this breakdown, it was so easy to understand! this was my first take on it 😆 the ai prompt template you added made scripting it so easy creating this reel took me under an hour 🙏🙏</p>
      <img src="/landing/fb-01.jpg" alt="DM: This is something people would pay for. So incredibly grateful to you." width="900" height="529" loading="lazy">
      <img src="/landing/fb-02.jpg" alt="DM: I would've paid 100 dollars for this." width="834" height="228" loading="lazy">
      <img src="/landing/fb-04.jpg" alt="DM: One of the best work I have ever seen." width="900" height="332" loading="lazy">
      <img src="/landing/fb-05.jpg" alt="DM: Just finished reading it and made a script. Genuinely really good breakdown." width="900" height="429" loading="lazy">
      <img src="/landing/fb-06.jpg" alt="DM: Actionable and goated. I had a bunch of ideas on how to incorporate that into my own content." width="900" height="581" loading="lazy">
      <img src="/landing/fb-07.jpg" alt="DM: Man this is gold. You went all in." width="900" height="429" loading="lazy">
      <img src="/landing/fb-08.jpg" alt="DM: That freebie is cracked. Very very valuable." width="900" height="426" loading="lazy">
      <img src="/landing/fb-09.jpg" alt="DM: I just read through it, it's gold." width="900" height="229" loading="lazy">
    </div>
    <p class="swipe-hint">Swipe to see more →</p>
    <p class="note">Real DMs. Names and photos hidden for privacy.</p>
    %%CTA%%
  </div>
</section>

<section class="band course-band">
  <div class="wrap">
    <p class="label eyebrow">Why this isn't a course</p>
    <h2 class="big">I bought two courses. Over $5,000. I still had 44 followers.</h2>
    <div class="course">
      <figure class="shot"><img src="/landing/start.jpg" alt="Martin Wang's Instagram profile when he started: 35 posts, 44 followers" width="760" height="511"><figcaption class="tag label">35 posts in · 44 followers</figcaption></figure>
      <div class="copy">
        <p>This is my account after my first 35 posts. By then I had already paid for two courses that cost me over $5,000 combined, and I still hadn't learned anything I could use. I spent months studying hook theory while the algorithm was literally showing me what goes viral every day.</p>
        <p>Everything was <b>prerecorded</b>. Prerecorded means generic advice that won't stay up to date: just the fundamentals, the same ones you can find anywhere else for free.</p>
        <p>What actually worked was <b>breaking down other creators and watching their strategy in real time.</b> What's working for them right now is probably what's going to work for the next few months at least. I could take their strategy, study what was working, and study <b>why</b> they were doing what they were doing.</p>
        <div class="pull">Courses teach you the theory of why videos go viral. Creator Breakdowns shows you exactly what's working right now, why it works, and how to make it yours.</div>
        <p>So that's what this is. I break down the creators, I explain why they're doing what they're doing, and you learn at the same time as you find out the best strategies from the best people in the industry.</p>
        <div class="receipts">
          <div><b>$5K+</b><small>on two courses. Nothing to show for it</small></div>
          <div><b>44</b><small>followers after 35 posts</small></div>
          <div><b>+302K</b><small>followers in 30 days once I started breaking creators down</small></div>
        </div>
      </div>
    </div>
    %%CTA%%
  </div>
</section>

<!--open--><section class="scene price" id="scene-price" data-label="The price" style="--h:360vh">
  <div class="stick">
    <div class="wrap">
      <p class="label eyebrow">Okay but</p>
      <h2 class="omg-h">OMG this sounds SO good ✨ But how much is this going to cost?</h2>
      <p class="lead" style="margin:-14px 0 26px">I spent over $5,000 on courses that didn&rsquo;t work. I want this to be accessible to everyone.</p>
      <p class="step label"></p>
      <div class="lines" aria-live="polite"></div>
    </div>
    <p class="hint label">Scroll</p>
  </div>
</section><!--/open-->
<!--open--><section class="bigmac">
  <div class="wrap">
    <p class="lead">$19.99 every 4 weeks for four breakdowns. Here's what that actually is.</p>
    <div class="grid">
      <div class="tile"><b>1.5</b><span>Big Mac meals. That's 4 whole weeks.</span></div>
      <div class="tile"><b>$5</b><span>per breakdown. Literally.</span></div>
      <div class="tile"><b>1 day</b><span>a week without Starbucks and you can afford this.</span></div>
    </div>
  </div>
</section><!--/open-->

<section class="band" id="pricing">
  <div class="wrap">
    <p class="label eyebrow">Here's the math</p>
    <h2 class="big">Add it all up.</h2>
    <div class="sheet">
      <div class="grp">
        <p class="label eyebrow">The core: a new creator decoded every week</p>
        <div class="row"><span><b>4 creator breakdowns a month</b><small>What went viral, why, and a &ldquo;Do this first&rdquo; step by step</small></span><span>$267 a year</span></div>
        <div class="row"><span><b>The AI Script Button</b><small>Bring your idea. It helps you make it stronger</small></span><span>Included</span></div>
        <div class="row"><span><b>The full library</b><small>Tagged by difficulty and format</small></span><span>Included</span></div>
      </div>
      <!--open--><div class="grp">
        <p class="label eyebrow">Founding bonuses · every launch buyer</p>
        <div class="row"><span><b>Bonus 1: The Founding Library</b><small>4 creators already decoded, unlocked on day one</small></span><span>$97</span></div>
        <div class="row"><span><b>Bonus 2: Your First Viral Reel in 7 Days</b><small>The training, the checklist and the idea scorecard</small></span><span>$47</span></div>
        <div class="row"><span><b>Founding price, locked for life</b><small>$197 a year instead of $267</small></span><span>$70 a year</span></div>
      </div>
      <div class="grp">
        <p class="label eyebrow">Annual only · gone when doors close</p>
        <div class="row"><span><b>Bonus 3: The Hook Vault</b><small>50 proven hooks, matched to each format</small></span><span>$97</span></div>
        <div class="row star"><span><b>Bonus 4: The Trial Reels Playbook</b><small>Test 2 hooks before your followers ever see the video</small><em class="why-me">How I turned a video that got me 3K followers into an extra 30K.</em></span><span>$97</span></div>
        <div class="row"><span><b>Bonus 5: The Script Pack</b><small>10 fill-in scripts from the formats that keep winning</small></span><span>$37</span></div>
        %%REVIEW_ROW%%
        <div class="row sub"><span>Annual-only bonuses</span><span>$231 of extras</span></div>
      </div>
      <div class="total"><span>Total value on annual</span><span>$642+</span></div>
      <div class="today">
        <div><p class="label eyebrow">Founding price</p><p class="t" style="margin:8px 0 0">Today's price</p><p class="off">All of it for <em>$197 a year</em>. That&rsquo;s <em>$3.79 a week, 24% off</em>, and every annual-only bonus is yours. Or $19.99 every 4 weeks for the core and Bonuses 1 and 2.</p></div>
        <p class="p" style="margin:0">$197<small>/year</small><span class="yr">$3.79 a week · or $19.99 every 4 weeks</span></p>
      </div><!--/open-->
      <!--closed--><div class="today">
        <div><p class="label eyebrow">Next launch</p><p class="t" style="margin:8px 0 0">Doors are closed</p><p class="off">When doors open again it's <em>$26.99 every 4 weeks</em> or <em>$267 a year</em>. The waitlist hears first.</p></div>
        <p class="p" style="margin:0">$26.99<small> every 4 weeks</small><span class="yr">or $267/year</span></p>
      </div><!--/closed-->
    </div>
    <!--closed--><a class="pill label solid" href="#waitlist" data-scroll style="margin-top:30px"><span class="sq"></span><span>Join the waitlist</span><span aria-hidden="true">→</span></a><!--/closed-->
    <!--open--><div class="doors wide" role="note"><span class="label">Doors close</span><b>Sun Dec 13 · 11:59pm ET</b><span class="sub">After that, nobody can join until the next launch. And I don't know when that is yet lol.</span></div>
    <div class="plans" id="plans">
      <div class="plan best">
        <span class="best-tag label">Best deal</span>
        <p class="label">Annual</p>
        <p class="price">$197<small> every 52 weeks</small></p>
        <p class="permo">That&rsquo;s $3.79 a week · save 24%</p>
        <p class="lock">$197 locked forever. $267 after Sunday.</p>
        <p class="plan-for">For when you&rsquo;re committed to 1 full year of learning and growth.</p>
        <ul class="incl">
          <li>Everything in monthly</li>
          <li>Bonus 3: The Hook Vault</li>
          <li>Bonus 4: The Trial Reels Playbook</li>
          <li>Bonus 5: The Script Pack</li>
        </ul>
        %%REVIEW_CARD%%
        <p class="newyear"><b>Start 2027 with a system.</b> It took me a full year of showing up, most of it stuck at 44 followers, before my account finally took off. The best gift you can give yourself is a year of turning what's working into your own Reels. One year, one price, one year of consistency.</p>
        %%PLAN_ANNUAL%%
        <div class="mini-guar"><span class="seal-s">30</span><p><b>I-Gotchu Guarantee.</b> Read 4 breakdowns. Don&rsquo;t like it? Full refund within 30 days.</p></div>
        %%PROOF%%
      </div>
      <div class="plan">
        <p class="label">Monthly</p>
        <p class="price">$19.99<small> every 4 weeks</small></p>
        <p class="permo">About $5 a week · a new breakdown every week</p>
        <p class="was">$26.99 every 4 weeks next launch</p>
        <p class="lock">Founding price, locked for life</p>
        <p class="plan-for">The best place to start if you&rsquo;re iffy and just want to try it out.</p>
        <ul class="incl">
          <li>A new creator breakdown every week</li>
          <li>The AI Script Button</li>
          <li>The full library, tagged by difficulty and format</li>
          <li>Bonus 1: The Founding Library</li>
          <li>Bonus 2: Your First Viral Reel in 7 Days</li>
          <li class="no">Bonuses 3, 4 and 5 are annual only</li>
        </ul>
        <p class="bonus">Cancel anytime from your account page.</p>
        %%PLAN_MONTHLY%%
        <div class="mini-guar"><span class="seal-s">30</span><p><b>I-Gotchu Guarantee.</b> Read 4 breakdowns. Don&rsquo;t like it? Full refund within 30 days.</p></div>
      </div>
    </div><!--/open-->
    <div class="guar">
      <div class="seal">30<small>days</small></div>
      <div>
        <h3>The I-Gotchu Guarantee.</h3>
        <p><b>Read 4 breakdowns and try it. If for any reason you don't like it, ask for a refund within 30 days and we'll handle it for you.</b> Monthly or annual. You risk nothing except 30 minutes a week.</p>
      </div>
    </div>
  </div>
</section>

<!--open--><section class="deadline">
  <div class="wrap">
    <p class="label eyebrow">Read this part twice</p>
    <h2 class="shout">Doors close Sunday, December 13.</h2>
    <p class="time">11:59pm Eastern.</p>
    <p class="when">After that, nobody can join until the next launch. And I don't know when that is yet lol.</p>
    <div class="count" id="count" aria-label="Time left until doors close">
      <div><b data-u="d">0</b><small>days</small></div>
      <div><b data-u="h">0</b><small>hours</small></div>
      <div><b data-u="m">0</b><small>minutes</small></div>
      <div><b data-u="s">0</b><small>seconds</small></div>
    </div>
    <p class="after">Whoever joins before then keeps $19.99 every 4 weeks or $197 a year for as long as they stay a member. The next launch will be $26.99 every 4 weeks or $267 a year.</p>
  </div>
</section><!--/open-->
<!--closed--><section class="deadline" id="waitlist">
  <div class="wrap">
    <p class="label eyebrow">Doors are closed</p>
    <h2>Join the waitlist for the next launch.</h2>
    <p class="when">Doors closed on December 13. I don't know when the next launch is yet, so the waitlist is how you hear first.</p>
    <form action="/api/waitlist" method="post" class="wl-form">
      <input type="email" name="email" required placeholder="you@email.com" aria-label="Email">
      <button type="submit" class="pill label solid"><span class="sq"></span><span>Join the waitlist</span><span aria-hidden="true">→</span></button>
    </form>
    %%WL_NOTE%%
  </div>
</section><!--/closed-->

<section class="band">
  <div class="wrap">
    <p class="label eyebrow">Be honest with yourself</p>
    <h2 class="big">Read this before you buy.</h2>
    <div class="fit">
      <div class="yes">
        <p class="label eyebrow">This is for you if</p>
        <ul>
          <li><i></i>You're building a personal brand on Instagram and want to know what actually makes Reels blow up</li>
          <li><i></i>You post, or you're about to, and you're tired of guessing at hooks and topics</li>
          <li><i></i>You'd rather study proof than opinions. Every claim here comes with numbers and links</li>
          <li><i></i>You can give it 30 minutes a week to read and one night to apply</li>
          <li><i></i>You're at 0, 10K or 100K. The patterns scale</li>
        </ul>
      </div>
      <div class="no">
        <p class="label">This is not for you if</p>
        <ul>
          <li><i></i>You want someone to post for you</li>
          <li><i></i>You're looking for a growth hack or a loophole</li>
          <li><i></i>You expect results without posting consistently</li>
          <li><i></i>You want to copy a creator instead of learning the pattern behind them</li>
          <li><i></i>You're after editing or camera lessons. This is strategy</li>
        </ul>
      </div>
    </div>
    %%CTA%%
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2 class="big" style="margin-top:0">Questions</h2>
    <div class="faq">
      <details open><summary><span>What is Creator Breakdowns?</span><i>+</i></summary><p>Simplest way I can say it: courses teach you the <em>theory</em> of why videos go viral. Creator Breakdowns tells you exactly what&rsquo;s working <b>right now</b>, why it works, and how to make it yours.</p><p>Breaking down ONE viral video doesn&rsquo;t work. It might be luck, and you copy the wrong thing. So every week I break down up to 100 Reels from one creator and find the pattern that keeps showing up, so there&rsquo;s no way it&rsquo;s a coincidence. That&rsquo;s the pattern to copy.</p><p>I gave the method out for free, but most people have a life lol and can&rsquo;t spend 12 hours per creator. So I do it for you. Every week you get an in-depth breakdown that tells you EXACTLY what to post, why it&rsquo;s working right now, and how to make it work in your niche.</p></details>
      <details><summary><span>Does it work in my niche?</span><i>+</i></summary><p>Yes. The patterns aren&rsquo;t about the topic, they&rsquo;re about structure: the hook, the format, the order, and why people stop and share. That&rsquo;s why I pick creators from different niches on purpose. My biggest growth came from patterns I found in niches nothing like mine. And it&rsquo;s not just Instagram: the same patterns carry to TikTok and Shorts.</p></details>
      <details><summary><span>I&rsquo;m under 1K. Is this for me?</span><i>+</i></summary><p>Yes, most people who&rsquo;ve read the free breakdown are. Small accounts can go viral because Reels are shown to non-followers first. Lukas went from about 2,000 views a video to over 800K, then did it again with 1.1M. Start with Your First Viral Reel in 7 Days: it walks you from one breakdown to your first Reel.</p></details>
      <details><summary><span>I&rsquo;ve tried copying viral videos before and they flopped.</span><i>+</i></summary><p>Same, honestly. That&rsquo;s usually because you copied ONE video, and one video can be luck. Copying the surface (the words, the music) almost never works either. Every breakdown finds the pattern that shows up over and over, and shows you why it works, so you can make your own version. Not every video will hit, even mine don&rsquo;t. The point is to stack the odds so more of them do.</p></details>
      <details><summary><span>I don&rsquo;t have much time. How long does it take?</span><i>+</i></summary><p>About 10 minutes for the &ldquo;Do this first&rdquo; summary at the top, which takes you straight to the step by step. 20 to 30 minutes if you read the whole breakdown. Then one night to write and film your version.</p></details>
      <details><summary><span>Can I do this faceless?</span><i>+</i></summary><p>Yes. Plenty of the patterns are on-screen text, voiceover or B-roll, and the library is tagged by format so you can filter for the ones you can actually film.</p></details>
      <details><summary><span>Will this help me make money or get brand deals?</span><i>+</i></summary><p>Not directly, and I won&rsquo;t pretend it does. This is about getting seen: more views, more shares, more followers. Money and brand deals come after attention, and this is how you get the attention.</p></details>
      <details><summary><span>Monthly or annual? Can I switch later?</span><i>+</i></summary><p>Start with whatever fits right now. Monthly gets you the main thing: a new breakdown every week, the full library and the AI Script Button. Annual adds the bonuses on top and works out cheaper per week.</p><p>You can upgrade from monthly to annual anytime from your account page, and you get credit for the part you already paid for. Upgrade before doors close Sunday and you still lock in $197 a year. After that, annual is $267.</p></details>
      <details><summary><span>What if I don&rsquo;t like it?</span><i>+</i></summary><p>You&rsquo;re covered by the I-Gotchu Guarantee. Read 4 breakdowns and try it. If for any reason you don&rsquo;t like it, ask for a refund within 30 days and we&rsquo;ll handle it, monthly or annual. You can also cancel anytime from your account page. No emails, no calls.</p></details>
      <!--closed--><details><summary><span>When do doors open again?</span><i>+</i></summary><p>There's no date yet. Join the waitlist and you'll hear first.</p></details><!--/closed-->
    </div>
    %%CTA%%
  </div>
</section>

<section class="cta-final">
  <div class="wrap">
    <!--open--><div class="doors wide" role="note"><span class="label">Doors close</span><b>Sun Dec 13 · 11:59pm ET</b><span class="sub">After that, nobody can join until the next launch. And I don't know when that is yet lol.</span></div>
    <h2 class="big" style="margin-top:34px">One breakdown a week. $5 each.</h2>
    <p class="lead">A fresh strategy from a different niche every week. Lock in the founding price before doors close.</p>
    <a class="pill label solid" href="#pricing" data-scroll style="margin-top:30px"><span class="sq"></span><span>Join now</span><span aria-hidden="true">→</span></a><!--/open-->
    <!--closed--><p class="label eyebrow">Doors are closed</p>
    <h2 class="big">One breakdown a week.</h2>
    <p class="lead">A fresh strategy from a different niche every week. Join the waitlist and you'll hear first when doors open again.</p>
    <a class="pill label solid" href="#waitlist" data-scroll style="margin-top:30px"><span class="sq"></span><span>Join the waitlist</span><span aria-hidden="true">→</span></a><!--/closed-->
  </div>
</section>

<footer><div class="wrap"><span>© 2026 Creative Mode</span><span>Creators featured are not affiliated with or endorsed by Creative Mode. Breakdowns describe what I observed in their public content.</span><span class="legal"><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/refunds">Refunds</a> · <a href="mailto:martin@joincreativemode.com">martin@joincreativemode.com</a></span></div></footer>
`;
