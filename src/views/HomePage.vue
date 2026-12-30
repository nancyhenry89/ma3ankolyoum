<template>
<ion-page
  :class="[
    'home',
    themeClass,
    isArabic ? 'lang-ar' : 'lang-en',
    { 'day-themed': is2027Home },
  ]"
  :data-day-theme="is2027Home ? dayTheme : undefined"
  :style="{
    '--mk-fontScale': String(fontScale),
    ...homeDayStyles,
  }"
  :dir="pageDir"
  :lang="lang"
> 
    <ion-content :fullscreen="true" class="content">
      <div
        ref="engagementRoot"
        class="capture home"
        :class="[themeClass, { 'mk-capturing': isCapturing }]"
          :style="homeDayStyles"
      >
        <!-- Background -->
        <div class="bg"></div>

        <div class="wrap">
          <div class="home-entry-tools mkNoCapture" dir="rtl">
            <LanguageSwitch flag-only :current-language="lang" />
            <ion-button class="settingsBtn" fill="clear" size="small" :title="ui.settings"
              :aria-label="ui.settings" @click="openSettings">
              <IonIcon :icon="settingsOutline" aria-hidden="true" />
            </ion-button>
            <ion-button v-if="showAccountEntry" class="home-account-btn"
              size="small" :dir="pageDir" router-link="/tabs/account">
              <IonIcon slot="start" :icon="personCircleOutline" aria-hidden="true" />
              {{ accountUser ? (isArabic ? 'حسابي' : 'My account') : (isArabic ? 'تسجيل الدخول' : 'Sign in') }}
            </ion-button>
            <ion-button
              data-engagement="bible-plan" data-engagement-click="bible-plan"
              class="bible-plan-btn"
              size="small"
              :dir="pageDir"
              :router-link="`/tabs/bible-plan-2027?lang=${lang}`"
              router-direction="forward"
            >
              <IonIcon slot="start" :icon="bookOutline" aria-hidden="true" />
              {{ isArabic ? 'الكتاب المقدس ٢٠٢٧' : '2027 Bible Reading Plan' }}
            </ion-button>
          </div>
          <!-- =========================
               HEADER (DATA)
          ========================== -->
          <div class="header" v-if="hasDailyContent || is2027Home">
            <ion-button v-if="is2027Home" class="home-info mkNoCapture" fill="clear"
              :aria-label="ui.help" @click="showHomeHelp = true">
              <IonIcon :icon="informationCircleOutline" />
            </ion-button>

            <!-- Share (Web only) -->
            <ion-button
              v-if="isWeb && hasDailyContent"
              class="shareBtn mkNoCapture"
              fill="clear"
              size="small"
              @click="showShareSheet = true"
            >
              <IonIcon :icon="shareSocial" />
            </ion-button>

            <ion-action-sheet
              :is-open="showShareSheet"
              :header="ui.share"
              :cssClass="['share-sheet']"
              :buttons="shareButtons"
              @didDismiss="showShareSheet = false"
            />

            <!-- Brand -->
            <div class="brand" @click="onLogoSecretTap">
              <template v-if="isArabic">
                <div class="brand_name">معاً كل يوم</div>
                <div class="accent">مع</div>
                <div class="abouna">القمص يوحنا باقي</div>
              </template>

              <template v-else>
                <div class="brand_name">Together Every Day</div>
                <div class="accent">with</div>
                <div class="abouna">Fr. Yohanna Baky</div>
              </template>
            </div>
            <div
  v-if="hasJoinedConferenceAccess"
  class="conferenceHomeBtnWrap mkNoCapture"
>
  <button
    class="conferenceHomeBtn"
    type="button"
    @click="openMyConferences"
  >
    🎟️ {{ isArabic ? 'مؤتمراتي' : 'My Conferences' }}
  </button>
</div>
            <!-- Stores badges (Web only) -->
            <div class="storesSoon mkNoCapture" v-if="isWeb && hasDailyContent">
              <div class="storesTitle">{{ ui.comingSoon }}</div>

              <div class="storesRow mkNoCapture" aria-label="App Store and Google Play">
                <a
                  class="storeBadge"
                  href="https://apps.apple.com/app/%D9%85%D8%B9%D8%A7-%D9%83%D9%84-%D9%8A%D9%88%D9%85/id6756967997"
                  target="_blank"
                  rel="noopener"
                  aria-label="Download on the App Store"
                >
                  <img src="/badges/appstore.png" alt="Download on the App Store" />
                </a>

                <a
                  class="storeBadge"
                  href="https://play.google.com/store/apps/details?id=com.nancyhenry.ma3ankolyoum&pcampaignid=web_share"
                  target="_blank"
                  rel="noopener"
                  aria-label="Get it on Google Play"
                >
                  <img src="/badges/googleplay.png" alt="Get it on Google Play" />
                </a>
              </div>
            </div>

            <!-- Dates -->
            <DailyDateNavigation
              data-engagement="date"
              class="home-date-navigation mkNoCapture"
              :language="lang"
              :date-iso="selectedDateISO"
              :label="homepageCalendarLabel"
              :secondary="hasDailyContent ? copticDate : undefined"
              :next-disabled="selectedDateISO >= maxSelectableDate"
              :show-today="!isTodaySelected"
              selectable
              @previous="goPrevDay"
              @next="goNextDay"
              @pick="showDatePicker = true"
              @today="goToday"
            />

            <DailyContentImage v-if="is2027Home && hasDailyContent" :src="homeImage" :alt="homeImageAlt" />

            <Home2027
              v-if="is2027Home"
              :dateISO="selectedDateISO"
              :language="lang"
              :calendar-day="calendarDay"
              :calendar-loading="calendarLoading"
              :calendar-error="calendarError"
            >
              <template #liturgy>
                <LiturgyReadingCta
                  data-engagement="liturgy" data-engagement-click="liturgy"
                  class="mkNoCapture"
                  :date-iso="selectedDateISO"
                  :home-coptic-date="hasDailyContent ? copticDate : undefined"
                  :english="!isArabic"
                />
              </template>
            </Home2027>

            <template v-if="hasDailyContent">
              <!-- Occasions -->
              <OccasionsSection
                :data-engagement="oc_title || oc_content || oc_media || oc_vid ? 'occasion' : undefined"
                class="mkNoCapture"
                :youtube-id="oc_vid"
                :title="oc_title"
                :sub-title="oc_sub_title"
                :content="oc_content"
                :media-url="oc_media"
                :bg-color="oc_bg"
                :lang="lang"
              />

              <!-- Daily Audio CTA (Arabic only) -->
              <div v-if="isArabic && hasDailyAudio" class="audioCtaWrap mkNoCapture">
                <button
                  data-engagement="daily-audio" data-engagement-click="daily-audio"
                  class="audioPill"
                  type="button"
                  @click="openDailyAudioPlayer()"
                  aria-label="اسمع رسالة اليوم"
                >
                  <span class="audioPillIcon">🎧</span>
                  <span class="audioPillText">اسمع رسالة اليوم</span>
                </button>
              </div>

              <!-- Announcement -->
              <div
                v-if="hasAnnouncement"
                data-engagement="announcement"
                :data-engagement-click="hasOccasional ? 'announcement' : undefined"
                class="announcement-card"
                :class="{ hasOccasional: hasOccasional }"
                role="button"
                :tabindex="hasOccasional ? 0 : -1"
                @click="hasOccasional && openOccasional()"
                @keydown.enter.prevent="hasOccasional && openOccasional()"
                @keydown.space.prevent="hasOccasional && openOccasional()"
              >
                <div class="md" v-html="announcementHtml"></div>
              </div>

              <!-- Saint -->
              <div
                :data-engagement="hasSaint ? 'saint' : undefined"
                :data-engagement-click="hasSaint && (isArabic || is2027Home) ? 'saint' : undefined"
                class="saint"
                :class="{ clickable: hasSaint && (isArabic || is2027Home) }"
                @click="hasSaint && (isArabic || is2027Home) && openSaint()"
              >
                <span v-if="hasSaint">{{ saint }}</span>
                <span v-else>{{ ui.noSaint }}</span>
              </div>

              <!-- Title -->
              <div class="title">
                {{ title }}
              </div>
            </template>
            <template v-else-if="isLoading">
              <div class="saint skeleton"></div>
              <div class="title skeleton titleSk"></div>
            </template>
            <div v-else class="card" style="margin-top: 12px">
              <p class="text alignRight">{{ noDataMsg || ui.noData }}</p>
            </div>
          </div>

          <!-- =========================
               HEADER (LOADING)
          ========================== -->
          <div class="header" v-else-if="isLoading">
            <div class="brand skeleton"></div>
            <div class="dates skeleton"></div>
            <div class="saint skeleton"></div>
            <div class="title skeleton titleSk"></div>
          </div>

          <!-- =========================
               HEADER (NO DATA)
          ========================== -->
          <div class="header" v-else>
            <div class="brand">معًا كل يوم</div>
            <div class="card" style="margin-top: 12px">
              <p class="text alignRight">{{ noDataMsg || ui.noData }}</p>
            </div>
          </div>

          <!-- =========================
               DAILY AUDIO MINI PLAYER (fixed)
               - keep INSIDE capture, outside header
          ========================== -->
          <div class="mkMiniPlayer mkNoCapture" :class="{ open: dailyAudioOpen }">
            <div class="mkMiniInner">
              <div class="mkMiniHead">
                <div class="mkMiniMeta">
                  <div class="mkMiniTitle">🎧 رسالة اليوم</div>
                  <div class="mkMiniSub">{{ gregorianDate }} – {{ copticDate }}</div>
                </div>

                <button
                  class="mkMiniClose"
                  type="button"
                  @click="closeDailyAudioPlayer()"
                  aria-label="إغلاق"
                >
                  ✕
                </button>
              </div>

              <audio
                ref="dailyAudioEl"
                class="mkAudioPlayer"
                :src="dailyAudioUrl"
                controls
                preload="none"
                controlsList="nodownload"
                @error="dailyAudioError = true"
              />

              <div v-if="dailyAudioError" class="mkAudioErr">
                تعذر تشغيل الملف.
              </div>
            </div>
          </div>

          <!-- spacer to keep content readable above player -->
          <div class="mkPlayerSpacer" :class="{ open: dailyAudioOpen }" />

          <!-- =========================
               STORY
          ========================== -->
          <div
            class="card shareable"
            v-if="!isLoading && !noData"
            :data-engagement="hasStory ? 'story' : undefined"
            :ref="(el) => setSectionEl('story', el)"
          >
            <div v-if="hasStory" class="text alignRight md" v-html="storyHtml"></div>
            <p v-else class="text alignRight emptyMsg">{{ ui.noStory }}</p>

            <div class="reactRow mkNoCapture" v-if="hasStory">
              <button
                class="heartBtn"
                :class="{ active: reactMine.story.heart }"
                @click="onHeart('story')"
              >
                ❤️ <span class="count">{{ reactCounts.story.heart }}</span>
              </button>
            </div>

            <ion-button
              class="sectionShareBtn mkNoCapture"
              fill="clear"
              size="small"
              data-engagement-click="story"
              @click.stop="shareSection('story')"
              aria-label="Share story"
            >
              <IonIcon :icon="shareSocial" />
            </ion-button>
          </div>

          <div class="card" v-else-if="isLoading">
            <div class="skeleton-line"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>

          <!-- =========================
               VERSE
          ========================== -->
          <div
            class="verse shareable"
            v-if="!isLoading && !noData"
            :data-engagement="hasVerse ? 'verse' : undefined"
            :ref="(el) => setSectionEl('verse', el)"
          >
            <template v-if="hasVerse">
              <div class="verse-text">"{{ verseText }}"</div>
              <div class="verse-ref">{{ verseRef }}</div>
            </template>
            <div v-else class="verse-empty">{{ ui.noVerse }}</div>

            <div class="reactRow mkNoCapture" v-if="hasVerse">
              <button
                class="heartBtn"
                :class="{ active: reactMine.verse.heart }"
                @click="onHeart('verse')"
              >
                ❤️ <span class="count">{{ reactCounts.verse.heart }}</span>
              </button>
            </div>

            <ion-button
              class="sectionShareBtn mkNoCapture"
              fill="clear"
              size="small"
              data-engagement-click="verse"
              @click.stop="shareSection('verse')"
              aria-label="Share verse"
            >
              <IonIcon :icon="shareSocial" />
            </ion-button>
          </div>

          <div class="card" v-else-if="isLoading">
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>

          <!-- =========================
               REFLECTION
          ========================== -->
          <div
            class="card shareable"
            v-if="!isLoading && !noData"
            :data-engagement="hasReflection ? 'reflection' : undefined"
            :ref="(el) => setSectionEl('reflection', el)"
          >
            <div v-if="hasReflection" class="text alignRight">
              <div class="card-title">{{ ui.reflection }}</div>
              <div class="md" v-html="reflectionHtml"></div>
            </div>

            <p v-else class="text alignRight emptyMsg">{{ ui.noReflection }}</p>

            <div class="reactRow mkNoCapture" v-if="hasReflection">
              <button
                class="heartBtn"
                :class="{ active: reactMine.reflection.heart }"
                @click="onHeart('reflection')"
              >
                ❤️ <span class="count">{{ reactCounts.reflection.heart }}</span>
              </button>
            </div>

            <ion-button
              class="sectionShareBtn mkNoCapture"
              fill="clear"
              size="small"
              data-engagement-click="reflection"
              @click.stop="shareSection('reflection')"
              aria-label="Share reflection"
            >
              <IonIcon :icon="shareSocial" />
            </ion-button>
          </div>

          <div class="card" v-else-if="isLoading">
            <div class="skeleton-line"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>
          <DailyPrayerCTANew
  v-if="lang === 'ar'"
  :key="selectedDateISO"
  :date-iso="selectedDateISO"
/>  
        <!-- =========================
               TRAINING
          ========================== -->
          <div
            class="training shareable"
            v-if="!isLoading && !noData"
            :data-engagement="hasTraining || (is2027Home && trainingImage) ? 'training' : undefined"
            :ref="(el) => setSectionEl('training', el)"
          >
            <div class="training-pill">{{ ui.training }}</div>

            <div v-if="hasTraining" class="training-text alignRight">
              {{ training }}
            </div>
            <div v-else-if="!is2027Home || !trainingImage" class="training-text alignRight emptyMsg">
              {{ ui.noTraining }}
            </div>

            <DailyContentImage v-if="is2027Home" :src="trainingImage" :alt="trainingImageAlt" />
            <div class="reactRow mkNoCapture" v-if="hasTraining">
              <button
                class="heartBtn"
                :class="{ active: reactMine.training.heart }"
                @click="onHeart('training')"
              >
                ❤️ <span class="count">{{ reactCounts.training.heart }}</span>
              </button>
            </div>

            <ion-button
              class="sectionShareBtn mkNoCapture"
              fill="clear"
              size="small"
              data-engagement-click="training"
              @click.stop="shareSection('training')"
              aria-label="Share training"
            >
              <IonIcon :icon="shareSocial" />
            </ion-button>
          </div>

          <div class="card" v-else-if="isLoading">
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>

          <button v-if="is2027Home && isArabic" data-engagement="agpeya" data-engagement-click="agpeya" class="agpeya-audio-row mkNoCapture" type="button" @click="openAgbiaAudio">
            <span class="agpeya-audio-label"><IonIcon :icon="volumeHighOutline" aria-hidden="true" />{{ ui.agpeyaAudio }}</span>
            <span class="agpeya-audio-arrow" aria-hidden="true">←</span>
          </button>

          <!-- =========================
               BIBLE + AGPEYA
          ========================== -->
          <div class="row" v-if="!isLoading && !noData">
            <!-- Bible card -->
            <button
              :data-engagement="hasBible ? 'bible' : undefined" data-engagement-click="bible"
              class="mini-card mini-click"
              type="button"
              @click="openChapter()"
              :disabled="!hasBible"
              :class="{ disabledCard: !hasBible }"
            >
              <div class="mini-head mini-head-row">
                <span>{{ ui.bible }}</span>

                <IonIcon class="bible-card-icon mkNoCapture" :icon="bookOutline" aria-hidden="true" />
              </div>

              <template v-if="hasBible">
                <div class="mini-sub bible-pill">{{ previewLabel || bibleLabel }}</div>

                <div v-if="previewTitle" class="mini-title">{{ previewTitle }}</div>
                <ul v-if="previewSections.length" class="mini-list">
                  <li v-for="(item, i) in previewSections" :key="i">{{ item }}</li>
                </ul>
              </template>

              <p v-else class="mini-body alignRight emptyMsg">
                {{ ui.noBible }}
              </p>
            </button>

            <div v-if="is2027Home" :data-engagement="liturgyQuote ? 'liturgy-quote' : undefined" class="mini-card liturgy-quote">
              <div class="mini-head">{{ ui.liturgy }}</div>
              <figure v-if="liturgyQuote">
                <span class="liturgy-quote-mark" aria-hidden="true">“</span>
                <blockquote class="mini-body daily-quote">{{ liturgyQuote }}</blockquote>
                <figcaption v-if="liturgyQuoteAuthor" class="mini-author">{{ liturgyQuoteAuthor }}</figcaption>
              </figure>
              <p v-else class="mini-body emptyMsg">{{ ui.noLiturgyQuote }}</p>
            </div>

            <!-- Agpeya card -->
            <div v-else :data-engagement="hasAgbia || hasAnyAgbiaAudio || isArabic ? 'agpeya' : undefined" class="mini-card">
              <div class="mini-head mini-head-row">
                <span>{{ ui.agbia }}</span>

                <ion-button
                  v-if="isArabic || hasAnyAgbiaAudio"
                  class="audioBtn mkNoCapture"
                  fill="clear"
                  size="small"
                  data-engagement-click="agpeya"
                  @click.stop="openAgbiaAudio()"
                  :aria-label="isArabic ? 'صوت الأجبية' : 'Agpeya audio'"
                >
                  <IonIcon :icon="volumeHighOutline" :class="{ dimIcon: !hasAnyAgbiaAudio }" />
                </ion-button>
              </div>

              <p v-if="hasAgbia" class="mini-body alignRight">
                {{ agbia }}
              </p>
              <p v-else class="mini-body alignRight emptyMsg">
                {{ ui.noAgbia }}
              </p>

              <div class="mini-author" v-if="agbia_author && hasAgbia">
                {{ agbia_author }}
              </div>
            </div>
          </div>

          <div class="row" v-else-if="isLoading">
            <div class="mini-card">
              <div class="mini-head skeleton" style="height: 44px; width: 100%"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line short"></div>
            </div>
            <div class="mini-card">
              <div class="mini-head skeleton" style="height: 44px; width: 100%"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line short"></div>
            </div>
          </div>

          <!-- =========================
               COPTIC
          ========================== -->
          <CopticSection
            data-engagement="coptic"
            ref="copticSectionRef"
            v-if="!isLoading && !noData"
            :dateISO="selectedDateISO"
            :contentBase="CONTENT_BASE"
            :lang="lang"
          />

          <div class="space"></div>

          <SpiritualNotesCard
            data-engagement="notebook"
            class="mkNoCapture"
            v-if="isTodaySelected && (hasDailyContent || is2027Home)"
            :todayISO="todayISOComputed"
            :lang="lang"
          />

          <div class="space"></div>
          <!-- Stores badges (Web only) - single instance -->
          <div class="storesSoon mkNoCapture" v-if="isWeb && !isLoading && !noData">
            <div class="storesTitle">{{ ui.comingSoon }}</div>

            <div class="storesRow mkNoCapture" aria-label="App Store and Google Play">
              <a
                class="storeBadge"
                href="https://apps.apple.com/app/%D9%85%D8%B9%D8%A7-%D9%83%D9%84-%D9%8A%D9%88%D9%85/id6756967997"
                target="_blank"
                rel="noopener"
                aria-label="Download on the App Store"
              >
                <img src="/badges/appstore.png" alt="Download on the App Store" />
              </a>

              <a
                class="storeBadge"
                href="https://play.google.com/store/apps/details?id=com.nancyhenry.ma3ankolyoum&pcampaignid=web_share"
                target="_blank"
                rel="noopener"
                aria-label="Get it on Google Play"
              >
                <img src="/badges/googleplay.png" alt="Get it on Google Play" />
              </a>
            </div>
          </div>

          <div class="space"></div>
        </div>
        <!-- end wrap -->
      </div>
      <!-- end capture -->

      <!-- ✅ ShareShot for SECTION share (native only) -->
      <div v-if="!isWeb" class="shareShotWrap mkNoCapture" aria-hidden="true">
        <div class="shareShot" ref="sectionShotRef">
          <div class="shotTop">
            <div class="shotTitle">{{ isArabic ? 'معًا كل يوم' : 'Together Every Day' }}</div>
            <div class="shotDate">{{ gregorianDate }} – {{ copticDate }}</div>
          </div>

          <div class="shotBody">
            <template v-if="shotKind === 'story'">
              <div class="shotHeading">{{ isArabic ? 'القصة' : 'Story' }}</div>
              <div class="md" v-html="storyHtml"></div>
            </template>

            <template v-else-if="shotKind === 'verse'">
              <div class="shotHeading">{{ isArabic ? 'الآية' : 'Verse' }}</div>
              <div class="shotVerse">"{{ verseText }}"</div>
              <div class="shotVerseRef">{{ verseRef }}</div>
            </template>

            <template v-else-if="shotKind === 'reflection'">
              <div class="shotHeading">{{ isArabic ? 'التأمل' : 'Meditation' }}</div>
              <div class="md" v-html="reflectionHtml"></div>
            </template>

            <template v-else-if="shotKind === 'training'">
              <div class="shotHeading">{{ isArabic ? 'خطوة لقدام' : 'A Step Forward' }}</div>
              <div class="shotTraining">{{ training }}</div>
            </template>
          </div>

          <div class="shotFooter">
            <span>{{ title }}</span>
            <span class="shotSmall">{{ isArabic ? 'مشاركة' : 'Share' }}</span>
          </div>
        </div>
      </div>

      <div v-if="isSharingDayImage" class="day-export-host" aria-hidden="true">
        <article ref="dayShareRef" class="day-export" :dir="pageDir" :lang="lang">
          <header>
            <div class="day-export-heading">
              <strong>{{ isArabic ? 'معًا كل يوم' : 'Together Every Day' }}</strong>
              <h1 v-if="title">{{ title }}</h1>
            </div>
            <div class="day-export-meta">
              <div>
                <p>{{ homeDateLabel }}<template v-if="copticDate"> · {{ copticDate }}</template></p>
                <p v-if="saint">{{ saint }}</p>
              </div>
            </div>
          </header>
          <div class="day-export-columns">
            <div>
              <section v-if="hasStory"><h2>{{ ui.story }}</h2><div v-html="storyHtml"></div></section>
              <section v-if="hasTraining">
                <h2>{{ ui.training }}</h2><p>{{ training }}</p>
              </section>
              <section v-if="hasAnnouncement"><div v-html="announcementHtml"></div></section>
              <section v-if="exportCopticWords.length">
                <h2>{{ isArabic ? 'لغتنا القبطية' : 'Our Coptic Language' }}</h2>
                <ul><li v-for="(word, index) in exportCopticWords" :key="index">{{ word.coptic }} · {{ word.meaning }}</li></ul>
              </section>
              <section v-if="is2027Home && calendarDay?.fastingStatus">
                <h2>{{ isArabic ? 'الصوم والأعياد' : 'Fasting and feasts' }}</h2>
                <p>{{ calendarDay.fastingName[lang] || (calendarDay.fastingStatus === 'fasting'
                  ? (isArabic ? 'صوم' : 'Fasting') : (isArabic ? 'لا يوجد صوم' : 'No fast')) }}</p>
              </section>
            </div>
            <div>
              <section v-if="hasVerse"><h2>{{ ui.verse }}</h2><p>{{ verseText }} {{ verseRef }}</p></section>
              <section v-if="hasBible">
                <h2>{{ ui.bible }}</h2>
                <p>{{ previewLabel || bibleLabel }} · {{ previewTitle }}</p>
                <ul v-if="previewSections.length"><li v-for="(item, index) in previewSections" :key="index">{{ item }}</li></ul>
              </section>
              <section v-if="is2027Home ? liturgyQuote : agbia">
                <h2>{{ is2027Home ? ui.liturgy : ui.agbia }}</h2>
                <p>{{ is2027Home ? liturgyQuote : agbia }}</p>
                <p>{{ is2027Home ? liturgyQuoteAuthor : agbia_author }}</p>
              </section>
              <section v-if="hasReflection"><h2>{{ ui.reflection }}</h2><div v-html="reflectionHtml"></div></section>
              <section v-if="oc_title || oc_sub_title || oc_content">
                <h2 v-if="oc_title">{{ oc_title }}</h2><p>{{ oc_sub_title }}</p><p>{{ oc_content }}</p>
              </section>
            </div>
          </div>
          <footer>ma3ankolyoum.org</footer>
        </article>
      </div>

      <!-- Date picker -->
      <ion-modal :is-open="showDatePicker" @didDismiss="showDatePicker = false">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ ui.pickDay }}</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="showDatePicker = false">{{ ui.close }}</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <ion-datetime
            presentation="date"
            :value="selectedDateISO"
            :max="maxSelectableDate"
            @ionChange="onDateChange"
          />

          <div class="hint">{{ ui.noFutureHint }}</div>
        </ion-content>
      </ion-modal>

      <ion-modal :is-open="showHomeHelp" @didDismiss="showHomeHelp = false" :dir="pageDir">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ ui.help }}</ion-title>
            <ion-buttons slot="end"><ion-button @click="showHomeHelp = false">{{ ui.close }}</ion-button></ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <ul v-if="helpVideos.length" class="help-links">
            <li v-for="video in helpVideos" :key="video.url">
              <a :href="video.url" target="_blank" rel="noopener noreferrer">{{ video.title }}</a>
            </li>
          </ul>
          <p v-else>{{ ui.noHelpVideos }}</p>
        </ion-content>
      </ion-modal>

      <!-- Settings Modal -->
      <ion-modal :is-open="showSettings" :dir="pageDir" @didDismiss="closeSettings()">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ ui.settings }}</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="closeSettings()">{{ ui.close }}</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="ion-padding">
          <div class="settingsRow">
            <div class="settingsLabel">{{ ui.trackingCircle }}</div>
            <ion-toggle :checked="showTrackingCircle" :aria-label="ui.trackingCircle"
              @ionChange="showTrackingCircle = $event.detail.checked" />
          </div>

          <div class="settingsRow">
            <div class="settingsLabel">{{ ui.darkMode }}</div>
            <ion-toggle :checked="theme === 'dark'" @ionChange="toggleTheme" />
          </div>

          <div class="settingsRow">
            <div class="settingsLabel">{{ ui.fontSize }}</div>
            <div class="rangeWrap">
              <ion-range
                :min="0.85"
                :max="1.2"
                :step="0.05"
                :value="fontScale"
                @ionChange="onFontScale"
              />
              <div class="rangeValue">{{ fontScale.toFixed(2) }}x</div>
            </div>
          </div>

          <template v-if="!isWeb">
            <div class="settingsRow">
              <div class="settingsLabel">{{ ui.dailyReminder }}</div>
              <ion-toggle :checked="reminderEnabled" @ionChange="onReminderToggle" />
            </div>

            <div class="settingsRow" v-if="reminderEnabled">
              <div class="settingsLabel">{{ ui.reminderTime }}</div>
              <input class="timeInput" type="time" v-model="reminderTime" />
            </div>

            <ion-button expand="block" fill="outline" @click="testReminder">
              {{ ui.testNotify }}
            </ion-button>
          </template>

          <div class="settingsRow">
            <div>
              <div class="settingsLabel">{{ isArabic ? 'تذكيرات العودة' : 'Return reminders' }}</div>
              <div class="return-reminder-hint">
                {{ returnRemindersAvailable
                  ? (isArabic ? 'بعد ٣ أيام ثم أسبوع، وبعدها كل شهر.' : 'After 3 days, a week, then monthly.')
                  : (isArabic ? 'متاحة في تطبيق الهاتف.' : 'Available in the mobile app.') }}
              </div>
            </div>
            <ion-toggle :checked="returnRemindersEnabled" :disabled="!returnRemindersAvailable || savingReturnReminder"
              :aria-label="isArabic ? 'تذكيرات العودة' : 'Return reminders'" @ionChange="onReturnReminderToggle" />
          </div>
          <p v-if="returnReminderError" class="return-reminder-hint" role="alert">{{ returnReminderError }}</p>
          <ion-button v-if="returnReminderPreview && returnRemindersEnabled" fill="outline" expand="block"
            @click="presentReturnReminderChoice()">
            {{ isArabic ? 'معاينة اختيار التذكيرات' : 'Preview reminder choices' }}
          </ion-button>

          <div class="hint">{{ ui.settingsHint }}</div>
        </ion-content>
      </ion-modal>

      <!-- About Modal -->
      <ion-modal :is-open="showAbout" @didDismiss="closeAbout()">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ ui.about }}</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="closeAbout()">{{ ui.close }}</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <!-- Arabic -->
          <section v-if="isArabic" class="about-app" dir="rtl" lang="ar">
            <h2>عن التطبيق</h2>

            <p>
              <strong>معاً كل يوم</strong> هو تطبيق روحي كنسي يهدف إلى مساندة الحياة الروحية اليومية
              من خلال قراءات وتأملات وتدريبات منتظمة تساعد على النمو الروحي والالتصاق بكلمة الله.
            </p>

            <h3>المصادر والاعتمادات</h3>
            <ul>
              <li><strong>إعداد المحتوى:</strong> القمص يوحنا باقي</li>
              <li><strong>الكتاب المقدس:</strong> الترجمة العربية فان دايك، بإذن من دار الكتاب المقدس</li>
              <li><strong>السنكسار:</strong> بحسب سنكسار دير السريان</li>
              <li><strong>التفسير:</strong> موسوعة كنيسة مارمرقس بمصر الجديدة</li>
            </ul>

            <h3>الجهة التابعة</h3>
            <p>
              يُقدَّم هذا التطبيق في إطار الخدمة الروحية، وهو تابع لـ <strong>كنيسة مارمرقس بمصر الجديدة</strong>.
            </p>
          </section>

          <!-- English -->
          <section v-else class="about-app" dir="ltr" lang="en">
            <h2>About the App</h2>

            <p>
              <strong>Together Everyday</strong> is a Christian spiritual app that supports daily spiritual life
              through regular readings, reflections, and practical exercises that help users grow spiritually
              and remain connected to the Word of God.
            </p>

            <h3>Sources & Credits</h3>
            <ul>
              <li><strong>Content prepared by:</strong> Fr. Yohanna Baky</li>
              <li><strong>Bible text:</strong> Arabic Van Dyck translation, used with permission from the Bible Society</li>
              <li><strong>Synaxarium:</strong> According to Deir El-Surian Synaxarium</li>
              <li><strong>Commentary:</strong> St. Mark Church Encyclopedia (Heliopolis, Cairo)</li>
            </ul>

            <h3>Affiliation</h3>
            <p>
              This app is provided as part of a spiritual ministry and is affiliated with
              <strong>St. Mark Church, Heliopolis (Egypt)</strong>.
            </p>
          </section>
        </ion-content>
      </ion-modal>

      <HomePopup :enabled="isArabic" />
    </ion-content>
    <DailyReadFloatingCTA
  v-if="showTrackingCircle"
  :locale="lang === 'en' ? 'en' : 'ar'"
  bottom="96px"
  side="16px"
  :zIndex="99999"
  class="mkNoCapture"
/>
  </ion-page>
</template>


<script setup lang="ts">
import { observeHomeEngagement } from '@/services/homeEngagement'
import DailyReadFloatingCTA from '@/components/DailyReadFloatingCTA.vue'
import {
  IonContent,
  IonPage,
  IonModal,
  IonDatetime,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonToggle,
  IonRange,
  IonActionSheet,
  IonIcon
} from '@ionic/vue'
import DailyContentImage from '@/components/DailyContentImage.vue'
import { englishBibleLabel, englishBookName } from '@/services/englishBible'
import { BOOKS } from '@/data/bibleBooks'
import { accountUser, showAccountEntry } from '@/services/accountAuth'
import {
  presentReturnReminderChoice, returnReminderPreview, returnRemindersAvailable, returnRemindersEnabled,
  setReturnReminders,
} from '@/services/returnReminders'
import { getBibleChapter, updateBibleChapter } from '@/services/bibleOffline'
import { HOME_HELP_VIDEOS } from '@/config/homeHelp'
import { DAILY_SOURCES, getDailySource } from '@/config/dailySources'
import { useHomeCalendar } from '@/composables/useHomeCalendar'
import '@/theme/day-themes.css'
import HomePopup from "@/components/HomePopup.vue"
import OccasionsSection from "@/components/OccasionsSection.vue"
import DailyPrayerCTANew from "@/components/DailyPrayerCTANew.vue"
import { onMounted, onBeforeUnmount, ref, computed, watch } from 'vue'
import { onIonViewDidEnter, onIonViewWillLeave, type DatetimeChangeEventDetail } from '@ionic/vue'
import { useRouter, useRoute } from 'vue-router'
import Papa from 'papaparse'
import Home2027 from '@/components/home/Home2027.vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { IonMenuButton } from '@ionic/vue'
import SpiritualNotesCard from "@/components/SpiritualNotesCard.vue";
import { getLocalJoinedConferences } from '@/services/conferenceLocal'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useIonRouter } from '@ionic/vue'

import CopticSection from '@/components/CopticSection.vue'

import { shareOutline, volumeHighOutline, bookOutline, shareSocial, informationCircleOutline, personCircleOutline, settingsOutline } from 'ionicons/icons'
import { readDayCache, writeDayCache } from '@/utils/dayCache'
import { scheduleDailyReminder, disableDailyReminder, sendTestReminder } from '@/services/reminder'

import { listenReactions, toggleHeart } from '@/services/reactions'
import { Share } from '@capacitor/share'
import { Filesystem, Directory } from '@capacitor/filesystem'

import { hasReminderPermission, resyncReminderIfNeeded,requestReminderPermission  } from '@/services/reminder'

import { nextTick } from "vue"
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { setAppLanguage } from '@/composables/useAppLanguage'
import DailyDateNavigation from '@/components/DailyDateNavigation.vue'
import LiturgyReadingCta from '@/components/LiturgyReadingCta.vue'
function getShareFooter(lang: 'ar' | 'en') {
  const android = 'https://play.google.com/store/apps/details?id=com.nancyhenry.ma3ankolyoum'
  const ios = 'https://apps.apple.com/app/%D9%85%D8%B9%D8%A7-%D9%83%D9%84-%D9%8A%D9%88%D9%85/id6756967997'
  const web = 'Ma3ankolyoum.org'

  if (lang === 'ar') {
    return [
      'معًا كل يوم – مع القمص يوحنا باقي',
      `🔗 Android: ${android}`,
      `🔗 iPhone: ${ios}`,
      `🔗 Web: ${web}`,
      '❤️ ابدأ يومك مع الله',
      '📲 تمت المشاركة من تطبيق “معًا كل يوم”',
    ].join('\n')
  }

  return [
    'Together Every Day – with Fr. Yohanna Baky',
    `🔗 Android: ${android}`,
    `🔗 iPhone: ${ios}`,
    `🔗 Web: ${web}`,
    '❤️ Start your day with God',
    '📲 Shared from the “Together Every Day” app',
  ].join('\n')
}
// ===== Daily Audio Mini Player (inline) =====
const dailyAudioOpen = ref(false)
const dailyAudioError = ref(false)
const dailyAudioEl = ref<HTMLAudioElement | null>(null)

const dailyAudioUrl = computed(() => {
  // daily_audio already contains full url from sheet
  return String(daily_audio.value || '').trim()
})

async function openDailyAudioPlayer() {
  if (!isArabic.value || !hasDailyAudio.value) return
  dailyAudioError.value = false
  dailyAudioOpen.value = true

  await nextTick()
  try {
    await dailyAudioEl.value?.play()
  } catch {
    // iOS might block autoplay; user can press play from controls
  }
}

function closeDailyAudioPlayer() {
  dailyAudioOpen.value = false
  try { dailyAudioEl.value?.pause() } catch {}
}

function buildSectionShareText(kind: ShareKind, lang: 'ar'|'en') {
  const sectionTitle =
    lang === 'ar'
      ? ({
          story:'القصة',
          verse:'الآية',
          reflection:'التأمل',
          training:'خطوة لقدّام',
          bible:'الكتاب المقدس',
          agbia:'الأجبية',
          coptic:'القبطي',
        } as const)[kind] || 'مشاركة'
      : ({
          story:'Story',
          verse:'Verse',
          reflection:'Meditation',
          training:'A Step Forward',
          bible:'Bible',
          agbia:'Agpeya',
          coptic:'Coptic',
        } as const)[kind] || 'Share'

  const sectionBody = getSectionPlainText(kind as any, lang)

  return [
    `${sectionTitle}`,
    '',
    sectionBody,
    '',
    '—',
    getShareFooter(lang),
  ].join('\n')
}

type SectionShareKind = 'story' | 'verse' | 'reflection' | 'training'

async function shareSectionText(kind: SectionShareKind, lang:'ar'|'en') {
  const text = buildSectionShareText(kind, lang)
  await Share.share({ title: lang === 'ar' ? 'معًا كل يوم' : 'Together Every Day', text })
}
function getSectionPlainText(kind: ShareKind, lang:'ar'|'en') {
  if (kind === 'verse') return `"${verseText.value}"\n${verseRef.value}`
  if (kind === 'training') return training.value || ''
  if (kind === 'story') return stripHtml(storyHtml.value || '')
  if (kind === 'reflection') return stripHtml(reflectionHtml.value || '')

  // ✅ اختياري: Bible/Agbia/Coptic كـ نص بسيط
  if (kind === 'bible') return `${previewLabel.value}\n${previewTitle.value}\n${(previewSections.value||[]).join('\n')}`.trim()
  if (kind === 'agbia') return [agbia.value, agbia_author.value ? `(${agbia_author.value})` : ''].filter(Boolean).join('\n')
  if (kind === 'coptic') return '' // لو مش عندك نص جاهز هنا

  return ''
}

function stripHtml(html: string) {
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.textContent || div.innerText || '').trim()
}

const sectionShotRef = ref<HTMLElement | null>(null)
const shotKind = ref<ReactKey>('story') // reuse ReactKey: story/verse/reflection/training

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

type Lang = 'ar' | 'en'
const lang = ref<Lang>((localStorage.getItem('mk_lang') as Lang) || 'ar')
const isArabic = computed(() => lang.value === 'ar')
const pageDir = computed(() => (isArabic.value ? 'rtl' : 'ltr'))

const router = useRouter()
const route = useRoute()
const conferenceTapCount = ref(0)
let conferenceTapTimer: any = null

const hasJoinedConferenceAccess = ref(false)

function refreshConferenceAccess() {
  hasJoinedConferenceAccess.value = getLocalJoinedConferences().length > 0
}

function onLogoSecretTap() {
  conferenceTapCount.value++

  clearTimeout(conferenceTapTimer)

  conferenceTapTimer = setTimeout(() => {
    conferenceTapCount.value = 0
  }, 1500)

  if (conferenceTapCount.value >= 7) {
    conferenceTapCount.value = 0
    router.push('/conferences/join')
  }
}

function openMyConferences() {
  router.push('/conferences')
}
const ionRouter = useIonRouter()
onMounted(() => {
  App.addListener('backButton', () => {
    if (!ionRouter.canGoBack()) App.exitApp()
  })
  refreshConferenceAccess()
})

function applyLangFromQueryOnce() {
  const queryLang = route.query.lang
  if (route.name !== 'Home' || (queryLang !== 'en' && queryLang !== 'ar')) return false

  const changed = lang.value !== queryLang
  lang.value = queryLang
  setAppLanguage(queryLang)
  const query = { ...route.query }
  delete query.lang
  void router.replace({ query })
  return changed
}

const allowFuture = computed(() => route.query.debugFuture === '1')

// ====== Settings modal ======
const showSettings = ref(false)
const savingReturnReminder = ref(false)
const returnReminderError = ref('')

async function onReturnReminderToggle(event: CustomEvent<{ checked: boolean }>) {
  const toggle = event.target as HTMLIonToggleElement
  savingReturnReminder.value = true
  returnReminderError.value = ''
  try {
    if (!await setReturnReminders(event.detail.checked)) {
      returnReminderError.value = isArabic.value ? 'يُرجى السماح بالإشعارات من إعدادات الهاتف.' : 'Allow notifications in your phone settings.'
    }
  } catch {
    returnReminderError.value = isArabic.value ? 'تعذّر تحديث تذكيرات العودة.' : 'Could not update return reminders.'
  } finally {
    toggle.checked = returnRemindersEnabled.value
    savingReturnReminder.value = false
  }
}
const showTrackingCircle = ref(localStorage.getItem('mk_show_reading_circle') !== '0')
watch(showTrackingCircle, value => localStorage.setItem('mk_show_reading_circle', value ? '1' : '0'))
const showHomeHelp = ref(false)
const helpVideos = computed(() => HOME_HELP_VIDEOS[lang.value])
const showAbout = ref(false)

watch(
  () => route.query.modal,
  (v) => {
    showSettings.value = v === 'settings'
    showAbout.value = v === 'about'
  },
  { immediate: true }
)


function openSettings() {
  router.push({ query: { ...route.query, modal: 'settings' } })
}

function closeSettings() {
  showSettings.value = false
  if (route.query.modal !== 'settings') return
  const { modal, ...query } = route.query
  router.replace({ query })
}
function syncLangFromStorage() {
  const v = (localStorage.getItem('mk_lang') as any) === 'en' ? 'en' : 'ar'
  lang.value = v
}

onMounted(() => {
  const handler = () => {
    const previous = lang.value
    syncLangFromStorage()
    if (previous !== lang.value) void loadByDate(selectedDateISO.value)
  }

  const refreshAccountPreferences = () => {
    theme.value = localStorage.getItem('mk_theme') === 'dark' ? 'dark' : 'light'
    fontScale.value = Number(localStorage.getItem('mk_fontScale') || '1')
    reminderEnabled.value = localStorage.getItem('mk_reminder_enabled') === '1'
    reminderTime.value = localStorage.getItem('mk_reminder_time') || '09:00'
    showTrackingCircle.value = localStorage.getItem('mk_show_reading_circle') !== '0'
    applyPrefs()
    window.dispatchEvent(new Event('mk:lang-changed'))
  }
  window.addEventListener('mk:lang-changed', handler)
  window.addEventListener('mk:account-restored', refreshAccountPreferences)
  onBeforeUnmount(() => {
    window.removeEventListener('mk:lang-changed', handler)
    window.removeEventListener('mk:account-restored', refreshAccountPreferences)
  })
})

function closeAbout() {
  showAbout.value = false
  const q = { ...route.query }
  delete (q as any).modal
  router.replace({ query: q })
}

// ====== Share sheet ======
const showShareSheet = ref(false)
const dayShareRef = ref<HTMLElement | null>(null)
const copticSectionRef = ref<InstanceType<typeof CopticSection> | null>(null)
const exportCopticWords = computed(() => copticSectionRef.value?.getShareWords() ?? [])
const isSharingDayImage = ref(false)
const isCapturing = ref(false)
type ShareKind = 'story' | 'verse' | 'reflection' | 'bible' | 'agbia' | 'coptic' | 'training'

const sectionEls = ref<Record<ShareKind, HTMLElement | null>>({
  story: null,
  verse: null,
  reflection: null,
  bible: null,
  agbia: null,
  coptic: null,
  training: null
})

import type { ComponentPublicInstance } from 'vue'

function setSectionEl(kind: ShareKind, el: Element | ComponentPublicInstance | null) {
  const dom =
    (el as any)?.$el instanceof HTMLElement
      ? ((el as any).$el as HTMLElement) // component root element
      : (el as any) instanceof HTMLElement
        ? ((el as any) as HTMLElement)  // normal element
        : null

  sectionEls.value[kind] = dom
}

const isWeb = computed(() => !Capacitor.isNativePlatform())
function forceHideNoCapture(root?: HTMLElement | null) {
  const scope: ParentNode = root || document;

  const els = Array.from(scope.querySelectorAll<HTMLElement>(".mkNoCapture"));

  // احفظ الستايل القديم
  const prev = new Map<HTMLElement, string | null>();

  for (const el of els) {
    prev.set(el, el.getAttribute("style"));
    el.style.setProperty("display", "none", "important");
  }

  // مهم: كمان اخفي أي streaks بالاسم لو حصل إن الكلاس مش راكب على root
  // (اختياري بس مفيد)
  const streaks = Array.from(document.querySelectorAll<HTMLElement>(".srCard, .srWrap, .srCardWrap"));
  for (const el of streaks) {
    if (!prev.has(el)) {
      prev.set(el, el.getAttribute("style"));
      el.style.setProperty("display", "none", "important");
    }
  }

  return () => {
    for (const [el, old] of prev.entries()) {
      if (old === null) el.removeAttribute("style");
      else el.setAttribute("style", old);
    }
  };
}

function raf2() {
  return new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}
async function shareAsImageWeb() {
  if (!hasDailyContent.value || isSharingDayImage.value) return

  showShareSheet.value = false
  isSharingDayImage.value = true
  try {
    await nextTick()
    const exportEl = dayShareRef.value
    if (!exportEl) return
    await document.fonts?.ready

    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(exportEl, {
      backgroundColor: '#f3f8f7',
      useCORS: true,
      scale: 1.5,
      windowWidth: 1200,
      ignoreElements: element => element.tagName === 'IMG',
      width: exportEl.scrollWidth,
      height: exportEl.scrollHeight,
    })
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('Image export failed')

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ma3an-kol-youm-${selectedDateISO.value}.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (error) {
    console.error(error)
    alert(isArabic.value ? 'تعذّر إنشاء الصورة.' : 'Unable to create the image.')
  } finally {
    isSharingDayImage.value = false
  }
}
async function shareSectionImage(kind: ShareKind) {
  if (noData.value || isLoading.value) return

  // ✅ Web: keep your current behavior (no change)
  if (isWeb.value) {
    const el = sectionEls.value[kind]
    if (!el) return
    isCapturing.value = true
    await new Promise(requestAnimationFrame)
    const restore = forceHideNoCapture(el)
    await raf2()
    try {
      await (document as any).fonts?.ready
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(el, {
        backgroundColor: '#ffffff',
        useCORS: true,
        scale: Math.min(3, window.devicePixelRatio * 2),
        ignoreElements: element => element.tagName === 'IMG',
      })

      const blob: Blob | null = await new Promise(resolve =>
        canvas.toBlob(b => resolve(b), 'image/png')
      )
      if (!blob || blob.size < 1000) return alert('فشل إنشاء الصورة')

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mky-${kind}-${Date.now()}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } finally {
      restore()
      isCapturing.value = false
    }
    return
  }

  // ✅ Native: use ShareShot (painted but invisible)
  if (kind !== 'story' && kind !== 'verse' && kind !== 'reflection' && kind !== 'training') {
    // only the kinds we built shots for
    return
  }

  isCapturing.value = true
  try {
    shotKind.value = kind as any
    await nextTick()
    await (document as any).fonts?.ready?.catch(() => {})
    await sleep(60) // important: let it paint on iOS/Android

    const el = sectionShotRef.value
    if (!el) return

    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(el, {
      backgroundColor: '#ffffff',
      useCORS: true,
      scale: Math.min(3, window.devicePixelRatio * 2),
      ignoreElements: element => element.tagName === 'IMG',
      scrollX: 0,
      scrollY: 0,
    })

    const base64 = canvas.toDataURL('image/png').split(',')[1]
    const fileName = `mky-${kind}-${Date.now()}.png`

    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    })

    await Share.share({
      title: isArabic.value ? 'معًا كل يوم' : 'Together Every Day',
      url: saved.uri,
    })
  } catch (e) {
    console.error(e)
    alert('فشل مشاركة الصورة')
  } finally {
    isCapturing.value = false
  }
}

async function shareSection(kind: ShareKind) {
  if (noData.value || isLoading.value) return

  if (isWeb.value) {
    await shareSectionImage(kind)
    return
  }

  // native: only the 4 supported kinds
  if (!['story','verse','reflection','training'].includes(kind)) {
  await shareAsText()
  return
}

await shareSectionText(kind as SectionShareKind, lang.value)

}


const shareButtons = computed(() => {
  // ✅ Web: text + image
  if (isWeb.value) {
    return [
      { text: isArabic.value ? 'مشاركة كنص' : 'Share text', handler: () => { void shareAsText() } },
      { text: isArabic.value ? 'مشاركة كصورة' : 'Download image', handler: () => { void shareAsImageWeb() } },
      { text: isArabic.value ? 'إلغاء' : 'Cancel', role: 'cancel' }
    ]
  }
  // ✅ Mobile: text only
  return [
    { text: isArabic.value ? 'مشاركة كنص' : 'Share text', handler: () => { void shareAsText() } },
    { text: isArabic.value ? 'إلغاء' : 'Cancel', role: 'cancel' }
  ]
})

// ====== Content base ======
const APP_BASE_URL = new URL(import.meta.env.BASE_URL, window.location.origin).toString()
const CONTENT_BASE = Capacitor.isNativePlatform()
  ? 'https://nancyhenry89.github.io/ma3ankolyoum/content'
  : new URL('content', APP_BASE_URL).toString().replace(/\/$/, '')

function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// ====== UI strings ======
const ui = computed(() => {
  if (lang.value === 'en') {
    return {
      share: 'Share',
      story: 'Story',
      verse: 'Verse',
      reflection: 'Meditation',
      bible: 'Bible',
      agbia: 'Agpeya',
      liturgy: 'Divine Liturgy',
      noLiturgyQuote: 'No liturgy quote for this day.',
      agpeyaAudio: 'Listen to the Agpeya',
      help: 'How to use the app',
      noHelpVideos: 'Help videos will appear here when available.',
      trackingCircle: 'Show floating reading circle',
      training: 'A Step Forward',
comingSoon: 'Available now on Google Play and App Store',

      noData: 'No data available for this day.',
      noSaint: 'No Synaxarium for today.',
      noStory: 'No story for today.',
      noVerse: 'No verse for today.',
      noReflection: 'No reflection for today.',
      noBible: 'No Bible readings for today.',
      noAgbia: 'No Agpeya reading for today.',
      noTraining: 'No training for today.',

      pickDay: 'Pick a day',
      close: 'Close',
      noFutureHint: 'You cannot select days after today.',

      settings: 'Settings',
      darkMode: 'Dark mode',
      fontSize: 'Font size',
      dailyReminder: 'Daily reminder to read today’s message',
      reminderTime: 'Reminder time',
      testNotify: 'Test notification now',
      settingsHint: 'Settings are saved automatically on this device.',

      about: 'About'
    }
  }

  return {
    share: 'مشاركة',
    story: 'القصة',
    verse: 'الآية',
    reflection: 'التأمل',
    bible: 'الكتاب المقدس',
    agbia: 'الأجبية',
    liturgy: 'القداس',
    noLiturgyQuote: 'لا توجد أقوال عن القداس لهذا اليوم.',
    agpeyaAudio: 'اسمع الأجبية',
    help: 'طريقة استخدام التطبيق',
    noHelpVideos: 'ستظهر فيديوهات الشرح هنا عند توفرها.',
    trackingCircle: 'إظهار دائرة متابعة القراءة',
    training: 'خطوة لقدام',
    comingSoon: 'متاح الآن على Google Play و App Store',

    noData: 'لا توجد بيانات متاحة لهذا اليوم.',
    noSaint: 'لا يوجد سنكسار لهذا اليوم.',
    noStory: 'لا توجد قصة لهذا اليوم.',
    noVerse: 'لا توجد آية محددة لهذا اليوم.',
    noReflection: 'لا يوجد تأمل لهذا اليوم.',
    noBible: 'لا توجد قراءات كتاب مقدس مسجَّلة لهذا اليوم.',
    noAgbia: 'لا توجد قراءة من الأجبية لهذا اليوم.',
    noTraining: 'لا يوجد تدريب محدد لهذا اليوم.',

    pickDay: 'اختر يوم',
    close: 'إغلاق',
    noFutureHint: 'لا يمكن اختيار أيام بعد تاريخ اليوم.',

    settings: 'الإعدادات',
    darkMode: 'الوضع الليلي',
    fontSize: 'حجم الخط',
    dailyReminder: 'تذكير يومي لقراءة رسالة اليوم',
    reminderTime: 'وقت التذكير',
    testNotify: 'جرّب إشعار الآن',
    settingsHint: 'الإعدادات بتتخزن تلقائيًا على الجهاز.',

    about: 'عن التطبيق'
  }
})

// ====== Theme + Font scale (persist) ======
type ThemeMode = 'light' | 'dark'
const theme = ref<ThemeMode>((localStorage.getItem('mk_theme') as ThemeMode) || 'light')
const fontScale = ref<number>(Number(localStorage.getItem('mk_fontScale') || '1'))
const reminderEnabled = ref(localStorage.getItem('mk_reminder_enabled') === '1')
const reminderTime = ref(localStorage.getItem('mk_reminder_time') || '09:00')

const themeClass = computed(() => (theme.value === 'dark' ? 'theme-dark' : 'theme-light'))

function applyPrefs() {
  document.documentElement.setAttribute('data-mk-theme', theme.value)
}

function toggleTheme(ev: any) {
  theme.value = ev.detail.checked ? 'dark' : 'light'
  localStorage.setItem('mk_theme', theme.value)
  applyPrefs()
}

function onFontScale(ev: any) {
  const v = Number(ev?.detail?.value)
  fontScale.value = Number.isFinite(v) ? v : 1
  localStorage.setItem('mk_fontScale', String(fontScale.value))
}

// ====== Date picker ======
const showDatePicker = ref(false)
const selectedDateISO = ref(todayISO())
const {
  is2027Home,
  calendarDay,
  calendarLoading,
  calendarError,
  dayTheme,
  homeDayStyles,
} = useHomeCalendar(selectedDateISO)
const nowTick = ref(Date.now())

onMounted(() => {
  setInterval(() => { nowTick.value = Date.now() }, 60_000)
})

const todayISOComputed = computed(() => {
  nowTick.value
  return todayISO()
})

const isTodaySelected = computed(() => {
  return String(selectedDateISO.value).substring(0, 10) === todayISOComputed.value
})

const maxSelectableDate = computed(() => {
  if (!allowFuture.value) return todayISOComputed.value

  const latestContentYear = Math.max(...Object.keys(DAILY_SOURCES).map(Number))
  const endOfContentYear = `${latestContentYear}-12-31`
  return endOfContentYear > todayISOComputed.value ? endOfContentYear : todayISOComputed.value
})

function onDateChange(ev: CustomEvent<DatetimeChangeEventDetail>) {
  if (typeof ev.detail.value !== 'string') return

  const iso = ev.detail.value.substring(0, 10)
  if (!iso || iso > maxSelectableDate.value) return

  showDatePicker.value = false
  selectDate(iso)
}

/* ============================
   Reactions (Ionic-safe)
============================ */
type ReactKey = 'story' | 'verse' | 'reflection' | 'training'

const reactCounts = ref<Record<ReactKey, { heart: number }>>({
  story: { heart: 0 },
  verse: { heart: 0 },
  reflection: { heart: 0 },
  training: { heart: 0 }
})

const reactMine = ref<Record<ReactKey, { heart: boolean }>>({
  story: { heart: false },
  verse: { heart: false },
  reflection: { heart: false },
  training: { heart: false }
})

let unSubs: Array<() => void> = []
let reactionsActive = false

function makeItemId(kind: ReactKey) {
  const iso = String(selectedDateISO.value).substring(0, 10)
  return `${iso}:${kind}`
}

function stopReactions() {
  unSubs.forEach(fn => fn?.())
  unSubs = []
  reactionsActive = false
}

function startReactions() {
  stopReactions()
  reactionsActive = true

  const keys: ReactKey[] = ['story', 'verse', 'reflection', 'training']
  keys.forEach((k) => {
    const un = listenReactions(makeItemId(k), (payload) => {
      reactCounts.value[k].heart = Number(payload.counts.heart || 0)
      reactMine.value[k].heart = !!payload.me.heart
    })
    if (typeof un === 'function') unSubs.push(un)
  })
}

// ✅ Ionic lifecycle: الصفحة بتفضل cached، فلازم نبدأ/نقف هنا
onIonViewDidEnter(() => {
  if (sessionStorage.getItem('mk_home_return_today') === '1') {
    sessionStorage.removeItem('mk_home_return_today')
    goToday()
  }

  startReactions()
})

onIonViewWillLeave(() => {
  stopReactions()
})

// ✅ لما التاريخ يتغير وإحنا داخل الصفحة فقط
watch(
  () => selectedDateISO.value,
  () => {
    if (reactionsActive) startReactions()
  }
)

async function onHeart(kind: ReactKey) {
  const wasOn = !!reactMine.value[kind].heart
  reactMine.value[kind].heart = !wasOn
  reactCounts.value[kind].heart = Math.max(
    0,
    Number(reactCounts.value[kind].heart || 0) + (wasOn ? -1 : 1)
  )

  try {
    await toggleHeart(makeItemId(kind))
  } catch (e) {
    reactMine.value[kind].heart = wasOn
    reactCounts.value[kind].heart = Math.max(
      0,
      Number(reactCounts.value[kind].heart || 0) + (wasOn ? +1 : -1)
    )
    console.error(e)
  }
}
/* ============================
   End reactions
============================ */


// ====== Reminders ======

async function applyReminderSchedule(userInitiated = false) {
  if (isWeb.value) return

  if (!reminderEnabled.value) {
    await disableDailyReminder()
    return
  }

  // ✅ لا تطلب إذن إلا لو userInitiated
  if (!(await hasReminderPermission())) {
    if (!userInitiated) return

    const granted = await requestReminderPermission()
    if (!granted) {
      reminderEnabled.value = false
      localStorage.setItem('mk_reminder_enabled', '0')
      return
    }
  }

  const [h, m] = reminderTime.value.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return

  await scheduleDailyReminder(h, m, lang.value, userInitiated)
}

async function onReminderToggle(ev: any) {
  reminderEnabled.value = !!ev.detail.checked
  localStorage.setItem('mk_reminder_enabled', reminderEnabled.value ? '1' : '0')

  await applyReminderSchedule(true) // ✅ user initiated
}

watch(reminderTime, async () => {
  localStorage.setItem('mk_reminder_time', reminderTime.value)
  if (reminderEnabled.value) await applyReminderSchedule()
})

async function testReminder() {
  await sendTestReminder(lang.value)
}

// ====== Share as text ======
async function shareAsText() {
  if (noData.value || isLoading.value) return

  const lines: string[] = []
  lines.push(`${gregorianDate.value} – ${copticDate.value}`)

  if (saint.value) lines.push(`\nالسنكسار: ${saint.value}`)
  if (title.value) lines.push(`العنوان: ${title.value}`)

  if (story.value) {
    lines.push('\nالقصة:')
    lines.push(story.value)
  }

  if (verseText.value) {
    lines.push('\nالآية:')
    lines.push(`"${verseText.value}" ${verseRef.value || ''}`.trim())
  }

  if (reflection.value) {
    lines.push('\nالتأمل:')
    lines.push(reflection.value)
  }

  const bibleHead = previewLabel.value || bibleLabel.value
  const bibleTitleLine = previewTitle.value
  const sections = previewSections.value || []

  if (bibleHead || bibleTitleLine || sections.length) {
    lines.push('\nالكتاب المقدس:')
    if (bibleHead) lines.push(bibleHead)
    if (bibleTitleLine) lines.push(bibleTitleLine)
    if (sections.length) lines.push(sections.map(s => `• ${s}`).join('\n'))
  }

  if (is2027Home.value && liturgyQuote.value) {
    lines.push(`\n${ui.value.liturgy}`, liturgyQuote.value)
    if (liturgyQuoteAuthor.value) lines.push(liturgyQuoteAuthor.value)
  }

  if (!is2027Home.value && agbia.value) {
    lines.push(`\n${ui.value.agbia}`)
    lines.push(agbia.value)
    if (agbia_author.value) lines.push(`(${agbia_author.value})`)
  }

  if (training.value) {
    lines.push('\nالتدريب:')
    lines.push(training.value)
  }

  const text = lines.join('\n')

  if ((navigator as any).share) {
    await (navigator as any).share({ title: 'معًا كل يوم', text })
  } else {
    await navigator.clipboard?.writeText(text)
    alert('تم نسخ النص للمشاركة ✅')
  }
}

// ====== Data state ======
const gregorianDate = ref('')
const copticDate = ref('')
const saint = ref('')
const saintStory = ref('')
const oc_vid = ref('')
const oc_title = ref('')
const oc_sub_title = ref('')
const oc_content = ref('')
const oc_media = ref('')
const oc_bg = ref('') // optional

const title = ref('')
const story = ref('')
const verseText = ref('')
const verseRef = ref('')
const reflection = ref('')

const training = ref('')
const homeImage = ref('')
const homeImageAlt = ref('')
const trainingImage = ref('')
const trainingImageAlt = ref('')
const liturgyQuote = ref('')
const liturgyQuoteAuthor = ref('')

const announcement = ref('')
const hasAnnouncement = computed(() => !!String(announcement.value).trim())
// ===== Occasional (Announcement click -> audio page) =====
const occasional = ref('')         // filename from sheet column: occasional
const occasional_data = ref('')    // text from sheet column: occasional_data
const daily_audio = ref('')
const hasDailyAudio = computed(() => !!String(daily_audio.value).trim())

const hasOccasional = computed(() => !!String(occasional.value).trim())

// render occasional_data with new lines + markdown support (same pipeline you use)
const occasionalHtml = computed(() => mdToSafeHtml(occasional_data.value))
const announcementHtml = computed(() => mdToSafeHtml(announcement.value))

function openOccasional() {
  if (!hasOccasional.value) return

  router.push({
    path: `/occasional/${encodeURIComponent(occasional.value.trim())}`,
    query: {
      title: announcement.value || '',         // عنوان الصفحة
      data: occasional_data.value || ''        // النص يظهر هناك
    }
  })
}

function applySpecialMarks(md: string) {
  md = md.replace(/\+\+([^\n]+?)\+\+/g, (_m, inner) => {
    return `<span class="mkSpecial plus">${escapeHtml(inner.trim())}</span>`
  })

  md = md.replace(/(?:--|–)([^\n]+?)(?:--|–)/g, (_m, inner) => {
    return `<span class="mkSpecial dash">${escapeHtml(inner.trim())}</span>`
  })

  return md
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function mdToSafeHtml(md: string) {
  try {
    if (!md) return ''
    const withSpecial = applySpecialMarks(String(md))
    const html = marked.parse(withSpecial, { breaks: true, gfm: true })
    return DOMPurify.sanitize(String(html), {
      USE_PROFILES: { html: true },
      ADD_TAGS: ['span'],
      ADD_ATTR: ['class']
    })
  } catch (e) {
    console.error('mdToSafeHtml error:', e)
    return `<p>${escapeHtml(String(md || ''))}</p>`
  }
}

const storyHtml = computed(() => mdToSafeHtml(story.value))
const reflectionHtml = computed(() => mdToSafeHtml(reflection.value))

// ===== Bible preview =====
type ChapterPreview = {
  bookName: string
  bookNameEn?: string
  chapter: number
  chapterTitle: string
  sections: { title: string }[]
}

const chapterPreview = ref<ChapterPreview | null>(null)

const bibleBookKey = ref('') // Matthew
const bibleChapter = ref<number>(1)
const bibleTitle = ref('')
const bibleItems = ref<string[]>([])
const bibleFromSheet = ref(false)
const bibleIsEmptyFromSheet = ref(false)

const bookNameMapAr: Record<string, string> = { Matthew: 'متى' }

function getBookName(key: string) {
  const k = (key || '').trim()
  if (!k) return ''
  if (isArabic.value) return bookNameMapAr[k] || k
  const book = BOOKS.find(item => item.slug === k.toLowerCase())
  return englishBookName(book?.key ?? k)
}

const bibleLabel = computed(() => {
  const key = (bibleBookKey.value || '').trim()
  const ch = bibleChapter.value || 1
  const name = getBookName(key)
  return name ? `${name} ${ch}` : ''
})

const previewLabel = computed(() => {
  const ch = bibleChapter.value || 1

  const name = isArabic.value
    ? String(chapterPreview.value?.bookName || '').trim()
    : String(chapterPreview.value?.bookNameEn || '').trim()

  // JSON-only (no code maps)
  return name ? `${name} ${ch}` : ''
})


const previewTitle = computed(() => isArabic.value
  ? chapterPreview.value?.chapterTitle || bibleTitle.value
  : englishBibleLabel(chapterPreview.value?.chapterTitle, bibleTitle.value))

const previewSections = computed(() => {
  const list = chapterPreview.value?.sections?.map(s => s.title).filter(Boolean) || []
  const items = list.length ? list : bibleItems.value
  return isArabic.value ? items : items.filter(item => englishBibleLabel(item))
})

let previewRequest = 0
async function loadChapterPreview(bookKey: string, chapter: number) {
  const request = ++previewRequest
  const language = lang.value
  const date = selectedDateISO.value
  chapterPreview.value = null
  const slug = String(bookKey || 'Matthew').trim().toLowerCase()

  function showPreview(json: {
    bookName?: string
    bookNameEn?: string
    chapter?: number
    chapterTitle?: string
    chapterTitleEn?: string
    sections?: { title?: string; titleEn?: string }[]
  }) {
    if (request !== previewRequest || date !== selectedDateISO.value || language !== lang.value) return

    chapterPreview.value = {
      bookName: String(json.bookName || ''),
      bookNameEn: englishBibleLabel(json.bookNameEn, json.bookName),
      chapter: Number(json.chapter || chapter),
      chapterTitle: language === 'en' ? englishBibleLabel(json.chapterTitleEn, json.chapterTitle) : String(json.chapterTitle || ''),
      sections: (json.sections || []).map(section => ({
        title: language === 'en' ? englishBibleLabel(section.titleEn, section.title) : String(section.title || ''),
      })),
    }
  }

  try {
    showPreview(await getBibleChapter(slug, chapter, language))
    const updated = await updateBibleChapter(slug, chapter, language)
    if (updated) showPreview(updated)
  } catch (error) {
    console.error('Failed to load chapter preview', error)
  }
}

// ===== Agbia =====
const agbia = ref('')
const agbia_author = ref('')

const agbia_baker = ref('')
const agbia_third = ref('')
const agbia_sixth = ref('')
const agbia_ninth = ref('')
const agbia_sunset = ref('')
const agbia_sleep = ref('')

const hasAnyAgbiaAudio = computed(() => {
  return !!(
    String(agbia_baker.value).trim() ||
    String(agbia_third.value).trim() ||
    String(agbia_sixth.value).trim() ||
    String(agbia_ninth.value).trim() ||
    String(agbia_sunset.value).trim() ||
    String(agbia_sleep.value).trim()
  )
})

// ===== Flags =====
const hasStory = computed(() => !!String(story.value).trim())
const hasSaint = computed(() => !!String(saint.value).trim())
const hasVerse = computed(() => !!String(verseText.value).trim())
const hasReflection = computed(() => !!String(reflection.value).trim())
const hasAgbia = computed(() => !!String(agbia.value).trim())
const hasTraining = computed(() => !!String(training.value).trim())
const hasBible = computed(() => bibleFromSheet.value)

const isLoading = ref(false)
const noData = ref(false)
const noDataMsg = ref('')

const hasDailyContent = computed(() => !isLoading.value && !noData.value)
const engagementRoot = ref<HTMLElement | null>(null)
const engagementActive = ref(false)
onIonViewDidEnter(() => { engagementActive.value = true })
onIonViewWillLeave(() => { engagementActive.value = false })
watch([engagementRoot, engagementActive, selectedDateISO, lang], ([root, active, date, language], _, cleanup) => {
  if (root && active) cleanup(observeHomeEngagement(root, date, language))
}, { flush: 'post' })

const homepageCalendarLabel = computed(() =>
  new Intl.DateTimeFormat(isArabic.value ? 'ar-EG' : 'en-US', {
    calendar: 'gregory',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${selectedDateISO.value}T00:00:00Z`)),
)
const homeDateLabel = computed(() => {
  if (hasDailyContent.value && gregorianDate.value) return gregorianDate.value

  const date = new Date(`${selectedDateISO.value}T00:00:00Z`)
  return date.toLocaleDateString(isArabic.value ? 'ar-EG' : 'en-GB', {
    dateStyle: 'full',
    timeZone: 'UTC',
  })
})

function normalizeKeys(row: any) {
  const out: Record<string, any> = {}
  Object.keys(row || {}).forEach(k => {
    const nk = String(k).trim().toLowerCase().replace(/\s+/g, '_')
    out[nk] = row[k]
  })
  return out
}

function pick(row: any, ...keys: string[]) {
  for (const k of keys) {
    const kk = k.trim().toLowerCase().replace(/\s+/g, '_')
    if (row[kk] !== undefined && row[kk] !== null && String(row[kk]).trim() !== '') {
      return row[kk]
    }
  }
  return ''
}

function applyCachedDay(c: any) {
  gregorianDate.value = c.gregorianDate || ''
  copticDate.value = c.copticDate || ''
  saint.value = c.saint || ''
  oc_content.value = c.oc_content || ''
oc_media.value = c.oc_media || ''
oc_bg.value = c.oc_bg || ''

  saintStory.value = c.saintStory || ''
  announcement.value = c.announcement || ''
  occasional.value = c.occasional || ''
  occasional_data.value = c.occasional_data || ''

  title.value = c.title || ''
  story.value = c.story || ''
  verseText.value = c.verseText || ''
  verseRef.value = c.verseRef || ''
  reflection.value = c.reflection || ''

  bibleFromSheet.value = !!c.bibleFromSheet
  bibleIsEmptyFromSheet.value = !bibleFromSheet.value

  agbia.value = c.agbia || ''
  agbia_author.value = c.agbia_author || ''
  oc_vid.value = c.oc_vid || ''
oc_title.value = c.oc_title || ''
oc_sub_title.value = c.oc_sub_title || ''

  agbia_baker.value  = c.baker  || ''
  agbia_third.value  = c.third  || ''
  agbia_sixth.value  = c.sixth  || ''
  agbia_ninth.value  = c.ninth  || ''
  agbia_sunset.value = c.sunset || ''
  agbia_sleep.value  = c.sleep  || ''
  daily_audio.value = c.daily_audio || ''

  training.value = c.training || ''
  homeImage.value = c.homeImage || ''
  homeImageAlt.value = c.homeImageAlt || ''
  trainingImage.value = c.trainingImage || ''
  trainingImageAlt.value = c.trainingImageAlt || ''
  liturgyQuote.value = c.liturgyQuote || ''
  liturgyQuoteAuthor.value = c.liturgyQuoteAuthor || ''

  bibleBookKey.value = (c.bibleBookKey || 'Matthew').trim()
  bibleChapter.value = Number(c.bibleChapter || 1)
  bibleTitle.value = c.bibleTitle || ''
  bibleItems.value = Array.isArray(c.bibleItems) ? c.bibleItems : []

  if (bibleFromSheet.value) {
    loadChapterPreview(bibleBookKey.value, bibleChapter.value)
  } else {
    chapterPreview.value = null
  }
}

function clearData() {
  gregorianDate.value = ''
  copticDate.value = ''
  saint.value = ''
  saintStory.value = ''
  oc_content.value = ''
oc_media.value = ''
oc_bg.value = ''

  title.value = ''
  story.value = ''
  oc_vid.value = ''
oc_title.value = ''
oc_sub_title.value = ''

  verseText.value = ''
  verseRef.value = ''
  reflection.value = ''
  agbia.value = ''
  agbia_author.value = ''
  training.value = ''
  homeImage.value = ''
  homeImageAlt.value = ''
  trainingImage.value = ''
  trainingImageAlt.value = ''
  liturgyQuote.value = ''
  liturgyQuoteAuthor.value = ''
  announcement.value = ''
  occasional.value = ''
  occasional_data.value = ''

  bibleFromSheet.value = false
  bibleIsEmptyFromSheet.value = true
  chapterPreview.value = null
  daily_audio.value = ''

  bibleBookKey.value = ''
  bibleChapter.value = 1
  bibleTitle.value = ''
  bibleItems.value = []
}

// ===== rows cache =====
const rowsCache = new Map<string, Promise<Record<string, string>[]>>()

function fetchRows(url: string) {
  const cached = rowsCache.get(url)
  if (cached) return cached

  const request = fetch(url, { cache: 'no-store' })
    .then(async response => {
      if (!response.ok) throw new Error(`Daily content loading failed: ${response.status}`)

      const parsed = Papa.parse<Record<string, string>>(await response.text(), {
        header: true,
        skipEmptyLines: true,
      })
      return parsed.data.map(normalizeKeys).filter(row => row.date_iso)
    })
    .catch(error => {
      rowsCache.delete(url)
      throw error
    })

  rowsCache.set(url, request)
  return request
}

function applyRow(rowRaw: any) {
  const row = normalizeKeys(rowRaw)

  gregorianDate.value = pick(row, 'gregorian', 'gregorian_date')
  copticDate.value = pick(row, 'coptic', 'coptic_date')
  saint.value = pick(row, 'saint')
  saintStory.value = pick(row, 'saint_story', 'saintstory', 'synaxarium', 'synaxarion')

  title.value = pick(row, 'title')
  story.value = pick(row, 'story')
  verseText.value = pick(row, 'verse_text', 'verse')

  const vr = pick(row, 'verse_ref', 'verse_reference')
  verseRef.value = vr ? `(${vr})` : ''
  oc_content.value = pick(row, 'oc_content')
oc_media.value = pick(row, 'oc_media')
oc_bg.value = pick(row, 'oc_bg', 'oc_bg_color', 'oc_color')

  reflection.value = pick(row, 'reflection')
  announcement.value = pick(row, 'announcement', 'إعلان', 'announcements')
  daily_audio.value = pick(row, 'daily_audio', 'daily_message_audio', 'audio_daily')

  // Bible
  bibleBookKey.value = pick(row, 'bible_book', 'book_key') || 'Matthew'
  const chRaw = String(pick(row, 'bible_chapter', 'chapter') || '').trim()
  const chNum = parseInt(chRaw, 10)
  bibleChapter.value = Number.isFinite(chNum) && chNum > 0 ? chNum : 1

  bibleTitle.value = pick(row, 'bible_title', 'chapter_title')
  const itemsRaw = pick(row, 'bible_items', 'items')

  const sheetBook = String(pick(row, 'bible_book', 'book_key') || '').trim()
  const sheetChapterRaw = String(pick(row, 'bible_chapter', 'chapter') || '').trim()
  const sheetTitle = String(pick(row, 'bible_title', 'chapter_title') || '').trim()
  const sheetItems = String(pick(row, 'bible_items', 'items') || '').trim()

  const sheetHasBible = !!sheetBook || !!sheetChapterRaw || !!sheetTitle || !!sheetItems
  bibleFromSheet.value = sheetHasBible
  bibleIsEmptyFromSheet.value = !sheetHasBible
// Occasions (YouTube)
oc_vid.value = pick(row, 'oc_vid', 'ocvid', 'oc_video', 'occasion_vid')

// ⚠️ مهم: بلاش اسمها title/sub_title لو أنت أصلاً مستخدم title للعنوان الرئيسي.
// الأفضل في الشيت: oc_title / oc_sub_title
oc_title.value = pick(row, 'oc_title', 'occasions_title', 'occasion_title')
oc_sub_title.value = pick(row, 'oc_sub_title', 'occasions_sub_title', 'occasion_sub_title')

  // Occasional
  occasional.value = pick(row, 'occasional', 'occasion', 'audio')
  occasional_data.value = pick(row, 'occasional_data', 'occasion_data', 'occasional text', 'occasion_text')

  if (!sheetHasBible) {
    chapterPreview.value = null
    bibleItems.value = []
    bibleTitle.value = ''
  } else {
    bibleItems.value = String(itemsRaw || '')
      .split('|')
      .map((s: string) => s.trim())
      .filter(Boolean)

    loadChapterPreview(bibleBookKey.value || 'Matthew', bibleChapter.value || 1)
  }

  // Agbia
  agbia.value = pick(row, 'agbia', 'agpeya')
  agbia_author.value = pick(row, 'agbia_author', 'agpeya_author', 'agbiaauthor', 'agbia_author_name', 'agbia_author_ar')

  agbia_baker.value  = pick(row, 'baker', 'agbia_baker')
  agbia_third.value  = pick(row, 'third', 'agbia_third')
  agbia_sixth.value  = pick(row, 'sixth', 'agbia_sixth')
  agbia_ninth.value  = pick(row, 'ninth', 'agbia_ninth')
  agbia_sunset.value = pick(row, 'sunset', 'agbia_sunset', 'ghoroub')
  agbia_sleep.value  = pick(row, 'sleep', 'agbia_sleep', 'noum')

  homeImage.value = pick(row, 'home_image', 'home_image_url')
  homeImageAlt.value = pick(row, 'home_image_alt')
  trainingImage.value = pick(row, 'training_image', 'training_image_url')
  trainingImageAlt.value = pick(row, 'training_image_alt')
  liturgyQuote.value = pick(row, 'liturgy_quote', 'liturgy')
  liturgyQuoteAuthor.value = pick(row, 'liturgy_quote_author', 'liturgy_author')

  // Training
  training.value = pick(
    row,
    'training',
    'التدريب',
    'تدريب',
    'خطوة_لقدام',
    'خطوة_لقدام؟',
    'a_step_forward',
    'step_forward',
    'step'
  )
}

function saveDailyContent(targetISO: string, language: Lang) {
  writeDayCache(targetISO, {
    dateISO: targetISO,
    gregorianDate: gregorianDate.value,
    copticDate: copticDate.value,
    saint: saint.value,
    saintStory: saintStory.value,
    title: title.value,
    story: story.value,
    verseText: verseText.value,
    verseRef: verseRef.value,
    oc_content: oc_content.value,
    oc_media: oc_media.value,
    oc_bg: oc_bg.value,

    reflection: reflection.value,
    agbia: agbia.value,
    agbia_author: agbia_author.value,
    training: training.value,
    homeImage: homeImage.value,
    homeImageAlt: homeImageAlt.value,
    trainingImage: trainingImage.value,
    trainingImageAlt: trainingImageAlt.value,
    liturgyQuote: liturgyQuote.value,
    liturgyQuoteAuthor: liturgyQuoteAuthor.value,
    bibleBookKey: bibleBookKey.value,
    bibleChapter: bibleChapter.value,
    bibleTitle: bibleTitle.value,
    bibleItems: bibleItems.value,
    bibleFromSheet: bibleFromSheet.value,
    announcement: announcement.value,
    occasional: occasional.value,
    occasional_data: occasional_data.value,
    daily_audio: daily_audio.value,
    oc_vid: oc_vid.value,
    oc_title: oc_title.value,
    oc_sub_title: oc_sub_title.value,

    baker: agbia_baker.value,
    third: agbia_third.value,
    sixth: agbia_sixth.value,
    ninth: agbia_ninth.value,
    sunset: agbia_sunset.value,
    sleep: agbia_sleep.value,
  }, `home:${language}`)
}

function addDaysISO(iso: string, days: number) {
  const [y, m, d] = iso.substring(0, 10).split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)

  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')

  return `${yy}-${mm}-${dd}`
}

function selectDate(iso: string) {
  if (iso > maxSelectableDate.value) return

  selectedDateISO.value = iso
  loadByDate(iso).catch(console.error)
}

function goPrevDay() {
  selectDate(addDaysISO(selectedDateISO.value, -1))
}

function goNextDay() {
  selectDate(addDaysISO(selectedDateISO.value, 1))
}

function goToday() {
  selectDate(todayISOComputed.value)
}
let dailyContentRequest = 0

async function loadByDate(dateISO: string) {
  const request = ++dailyContentRequest
  const targetISO = dateISO.trim().substring(0, 10)
  const language = lang.value
  const scope = `home:${language}`
  const cached = readDayCache(targetISO, scope)

  isLoading.value = !cached
  noData.value = false
  noDataMsg.value = ''
  if (cached) applyCachedDay(cached)

  try {
    const url = getDailySource(targetISO, language)
    const rows = url ? await fetchRows(url) : []
    if (request !== dailyContentRequest) return

    const rowDate = (row: Record<string, string>) => row.date_iso.trim().substring(0, 10)
    const exactRow = rows.find(row => rowDate(row) === targetISO)
    const legacyFallback = targetISO.startsWith('2026-') && !exactRow
      ? [...rows].sort((a, b) => rowDate(b).localeCompare(rowDate(a)))[0]
      : undefined
    const row = exactRow ?? legacyFallback

    if (row) {
      applyRow(row)
      saveDailyContent(targetISO, language)
    } else {
      clearData()
      noData.value = true
    }
  } catch (error) {
    if (request !== dailyContentRequest) return

    console.error('Daily content loading failed:', error)
    if (cached) return

    clearData()
    noData.value = true
    noDataMsg.value = isArabic.value
      ? 'حصلت مشكلة في تحميل البيانات. تأكد من الإنترنت.'
      : 'Could not load daily content. Check your internet connection.'
  } finally {
    if (request === dailyContentRequest) isLoading.value = false
  }
}

// ===== Navigation =====
function openChapter() {
  if (!hasBible.value) return

  const bookKey = bibleBookKey.value.trim() || "Matthew"
  const ch = bibleChapter.value || 1

  router.push({
    name: "Chapter",
    params: { bookKey, chapter: String(ch) },
    query: { d: selectedDateISO.value, lang: lang.value }, // ✅ same day from sheet
  })
}

function openSaint() {
  if (!isArabic.value && !is2027Home.value) return
  router.push({ path: `/saint/${selectedDateISO.value}`, query: { lang: lang.value } })
}

function openAgbiaAudio() {
  const iso = selectedDateISO.value
  router.push({ path: `/agbia-audio/${iso}`, query: { lang: lang.value } })
}

// ===== init =====
isLoading.value = true

function selectedDateFromQuery() {
  if (typeof route.query.date !== 'string') return null
  const date = route.query.date.substring(0, 10)
  const day = new Date(`${date}T00:00:00Z`)
  return Number.isFinite(day.getTime())
    && day.toISOString().substring(0, 10) === date
    && date <= maxSelectableDate.value ? date : null
}

watch(() => [route.name, route.query.lang, route.query.date], () => {
  if (route.name !== 'Home') return
  const languageChanged = applyLangFromQueryOnce()
  const date = selectedDateFromQuery()
  if (date && date !== selectedDateISO.value) selectDate(date)
  else if (languageChanged) void loadByDate(selectedDateISO.value)
})

onMounted(async () => {
  applyPrefs()
  applyLangFromQueryOnce()
  selectedDateISO.value = selectedDateFromQuery() ?? selectedDateISO.value
  void loadByDate(selectedDateISO.value)

  if (!isWeb.value && reminderEnabled.value) {
    if (await hasReminderPermission()) {
      await resyncReminderIfNeeded()
    }
    }
})
</script>

<style scoped>
.day-export-host { position: fixed; inset-block-start: 0; inset-inline-start: -20000px; }
.day-export {
  box-sizing: border-box;
  width: 1100px;
  padding: 28px;
  background: #f1f5f4;
  color: #142427;
  font: 650 28px/1.55 system-ui, 'Noto Naskh Arabic', sans-serif;
}
.day-export[lang="ar"] { font-family: 'Noto Naskh Arabic', system-ui, sans-serif; }
.day-export header {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 22px;
  align-items: center;
  padding: 14px 22px;
  margin-bottom: 16px;
  border-radius: 16px;
  background: #183c3e;
  color: white;
}
.day-export-heading strong { font-size: 26px; font-weight: 750; color: #c8ede8; }
.day-export h1 { font-size: 40px; font-weight: 850; line-height: 1.2; }
.day-export-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  border-inline-start: 2px solid #6b9c98;
  padding-inline-start: 18px;
  font-size: 23px;
  font-weight: 750;
  line-height: 1.4;
}
.day-export h1, .day-export h2, .day-export p { margin: 0; }
.day-export p + p { margin-block-start: 6px; }
.day-export p { white-space: pre-line; }
.day-export-columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.day-export section { padding: 17px 20px; margin-bottom: 13px; border-radius: 14px; background: white; overflow-wrap: anywhere; }
.day-export h2 { margin-bottom: 8px; font-size: 31px; font-weight: 850; color: #135853; }
.day-export footer { text-align: center; color: #385653; font-size: 18px; }
.home-info { --color: var(--mk-accent); margin-block: 0 2px; }
.return-reminder-hint { font-size: .86rem; line-height: 1.55; opacity: .75; }
.bible-card-icon { font-size: 1.15rem; }
.agpeya-audio-row {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  margin-block: 8px;
  min-height: 54px;
  padding: 10px 42px;
  border: 1px solid #376171;
  border-radius: 16px;
  background: linear-gradient(120deg, #152a45 15%, #16494f);
  box-shadow: 0 8px 20px #0c2d4830;
  color: #f4fffd;
  font: 750 1rem/1.5 var(--mk-ui-font);
  cursor: pointer;
}
.agpeya-audio-label { display: inline-flex; align-items: center; justify-content: center; gap: 9px; }
.agpeya-audio-row ion-icon, .agpeya-audio-arrow { color: #9fe7db; font-size: 1.15rem; }
.agpeya-audio-arrow { position: absolute; inset-inline-end: 16px; top: 50%; transform: translateY(-50%); }
.agpeya-audio-row:hover { background: linear-gradient(120deg, #1a3553 15%, #1b5559); }
.agpeya-audio-row:focus-visible { outline: 2px solid var(--mk-accent); outline-offset: 3px; }
.help-links li { margin-block: 12px; }

  /* =========================================================
     Theme variables (keep as-is)
  ========================================================= */
  .home.theme-light {
    --mk-bg1: #f4f7fb;
    --mk-bg2: #ffffff;
  
    --mk-text: #0b1f33;
    --mk-card: #ffffff;
  
    --mk-accent: #20b2aa;   /* teal */
    --mk-dark: #182a44;     /* indigo/navy */
    --mk-danger: #ff2a00;
  
    --mk-border: rgba(24,42,68,0.10);
    --mk-shadow: 0 8px 18px rgba(10,20,30,0.07);
    --mk-shadow-strong: 0 14px 28px rgba(10,20,30,0.10);
  
    --mk-soft: rgba(32,178,170,0.12);
    --mk-soft-border: rgba(32,178,170,0.28);
  }
  
  .home.theme-dark {
    --mk-bg1: #060b12;
    --mk-bg2: #0b1220;
  
    --mk-text: #f5f7fa;
    --mk-card: rgba(255,255,255,0.08);
  
    --mk-accent: #28d6cc;
    --mk-dark: #0f1b2f;
    --mk-danger: #ff7a7a;
  
    --mk-border: rgba(255,255,255,0.14);
    --mk-shadow: 0 14px 28px rgba(0,0,0,0.45);
    --mk-shadow-strong: 0 18px 34px rgba(0,0,0,0.60);
  
    --mk-soft: rgba(40,214,204,0.20);
    --mk-soft-border: rgba(40,214,204,0.35);
  }
  
  /* =========================================================
     Global / Layout
  ========================================================= */
  .home {
    font-family: "Noto Naskh Arabic", system-ui, sans-serif;
    letter-spacing: 0;
  }
  .content { color: var(--mk-text); }
  
  .home.theme-dark,
  .home.theme-dark .content,
  .home.theme-dark .text,
  .home.theme-dark .mini-body,
  .home.theme-dark .mini-list,
  .home.theme-dark .mini-sub,
  .home.theme-dark .brand,
  .home.theme-dark .title {
    color: var(--mk-text);
  }
  
  /* Background */
  .bg{
  position: absolute;
  inset: 0;
  min-height: 100%;
  background:
    radial-gradient(1200px 600px at 20% -10%, rgba(32,178,170,0.22), transparent 60%),
    radial-gradient(900px 500px at 90% 0%, rgba(24,42,68,0.18), transparent 55%),
    linear-gradient(to bottom, var(--mk-bg1), var(--mk-bg2));
  z-index: 0;
  pointer-events: none;
}

  .wrap {
    position: relative;
    z-index: 1;
    padding: calc(env(safe-area-inset-top) + 22px) 16px 0;
    max-width: 720px;
    margin: 0 auto;

  }
  .capture.home{
  position: relative;
  overflow: visible; /* خليها visible عشان الصفحة تكمل */
}

/* وقت الالتقاط بس */
.capture.home.mk-capturing{
  overflow: hidden;
}


  .capture {  margin: 0 auto; }
  
  /* =========================================================
     Unified gradients (what you asked for)
  ========================================================= */
  /* Clickable (Saint + Bible title + Agbia title) */
  .home {
    --mk-clickable-grad:
      radial-gradient(600px 200px at 20% 0%, rgba(32,178,170,0.35), transparent 60%),
      linear-gradient(135deg, var(--mk-dark), rgba(16,27,47,0.90));
  }
  
  /* Verse + Training gradient: 28d6cc -> white */
  .home {
  --mk-soft-grad:
    radial-gradient(700px 240px at 15% 0%, rgba(40, 214, 204, 0.38), rgba(255, 255, 255, 0) 62%),
    linear-gradient(135deg, #28d6cc30, #f0f0f0);

}


/* أهم النصوص */
.brand{ font-size: calc(20px * var(--mk-fontScale)); }
.brand_name{ font-size: calc(16px * var(--mk-fontScale)); }
.brand .accent{ font-size: calc(14px * var(--mk-fontScale)); }
.abouna{ font-size: calc(15px * var(--mk-fontScale)); }

.dates{ font-size: calc(16px * var(--mk-fontScale)); }
.saint{ font-size: calc(18px * var(--mk-fontScale)); }

.title{ font-size: calc(38px * var(--mk-fontScale)); }

.text{ font-size: calc(22px * var(--mk-fontScale)); }
.emptyMsg{ font-size: calc(18px * var(--mk-fontScale)); }

.verse-text{ font-size: calc(24px * var(--mk-fontScale)); }
.verse-ref{ font-size: calc(16px * var(--mk-fontScale)); }
.verse-empty{ font-size: calc(18px * var(--mk-fontScale)); }

.mini-sub{ font-size: calc(16px * var(--mk-fontScale)); }
.bible-pill{ font-size: calc(20px * var(--mk-fontScale)); }
.mini-title{ font-size: calc(18px * var(--mk-fontScale)); }
.mini-list{ font-size: calc(15px * var(--mk-fontScale)); }
.mini-body{ font-size: calc(19px * var(--mk-fontScale)); }
.mini-author{ font-size: calc(20px * var(--mk-fontScale)); }

.training-pill{ font-size: calc(20px * var(--mk-fontScale)); }
.training-text{ font-size: calc(20px * var(--mk-fontScale)); }
.card-title{ font-size: calc(20px * var(--mk-fontScale)); }

  /* =========================================================
     Header
  ========================================================= */
  .header {
    text-align: center;
    margin-bottom: 14px;
    position: relative;
  }
  
  .brand,
  .title,
  .mini-head {
    font-family: var(--mk-ui-font);
  }
  
  .brand {
    font-weight: 900;
    color: var(--mk-text);
  }
  .brand_name { font-size: 16px; }
  .brand .accent { font-size: 14px; color: var(--mk-accent); }
  .abouna { font-size: 15px; }
  .mkSpecial{
  display: inline;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 900;
  background: rgba(40,214,204,0.18);
  border: 1px solid rgba(40,214,204,0.45);
  color: inherit;
}

.home.theme-dark .mkSpecial{
  background: rgba(56,242,229,0.14);
  border-color: rgba(56,242,229,0.22);
}

  .dates {
    margin-top: 6px;
    font-size: 16px;
    font-weight: 800;
    cursor: pointer;
    text-decoration: underline;
    opacity: 0.9;
    color: var(--mk-text);
    font-family:var(--mk-ui-font);
  }
  
  /* =========================================================
     Clickable elements (Saint + Bible & Agbia titles)
  ========================================================= */
  .saint {
    margin: 10px 0;
    padding: 10px 12px;
    border-radius: 16px;
    font-size: 18px;
    font-weight: 900;
    cursor: pointer;
    font-family:var(--mk-ui-font);
        background: var(--mk-clickable-grad);
    color: #ffffff;
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: var(--mk-shadow-strong);
  }
  
  /* Titles (Bible + Agbia) */
  .mini-head {
    width: 100%;
    border-radius: 14px;
    padding: 12px 12px;
    font-size: 20px;
    font-weight: 900;
    line-height: 1.2;
  
    background: var(--mk-clickable-grad);
    color: #ffffff;
    border: 1px solid rgba(255,255,255,0.16);
    box-shadow: var(--mk-shadow-strong);
  }
  
  /* header row (title + icon btn) */
  .mini-head-row{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
  }
  
  /* audio icon in the mini-head */
  .audioBtn{
    margin:0;
    padding:0;
    min-width:auto;
    height:auto;
    color:#fff;
    opacity: 0.95;
  }
  .home-date-navigation {
    width: min(100%, 35rem);
    margin: 12px auto 0;
  }

  .home-date-navigation :deep(.today-button) {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    border-color: #eeaca8;
    border-radius: 999px;
    background: #fff0ef;
    color: #a62923;
  }

  .home-date-navigation :deep(.today-button::before) {
    content: "";
    inline-size: 8px;
    block-size: 8px;
    flex: 0 0 8px;
    border-radius: 50%;
    background: #d53b36;
    box-shadow: 0 0 0 3px #d53b3620;
  }

  .home.theme-dark .home-date-navigation :deep(.today-button) {
    border-color: #a74f50;
    background: #3f262b;
    color: #ffc3be;
  }

  .home.theme-dark .home-date-navigation :deep(.today-button::before) {
    background: #ff7774;
  }

  .audioBtn[disabled]{ opacity:0.35; }
  .mini-head .audioBtn,
  .mini-head ion-icon { color:#fff !important; }
  
  /* =========================================================
     Title
  ========================================================= */
  .title {
    margin-top: 17px;
    line-height: 1.2;
    font-weight: 900;
    color: var(--mk-text);
  }
  .storeBadge.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(100%);
}

  .timeInput{
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--mk-border);
  background: var(--mk-card);
  color: var(--mk-text);
  font-weight: 800;
  min-width: 140px;
}

  .announcement-card {
  margin: 10px 0 6px;
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 15px;
  font-weight: 800;
  text-align: center;
  font-family:var(--mk-ui-font);
    background: linear-gradient(135deg, #ffd166, #fff1c1);
  color: #3a2c00;
  box-shadow: var(--mk-shadow);
}
.home.theme-dark .announcement-card {
  background: linear-gradient(135deg, #ffd166, #bfa14a);
  color: #1a1400;
}
.home-entry-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.home-entry-tools ion-button {
  min-height: 38px;
  margin: 0;
  --border-radius: 12px;
}
.settingsBtn {
  --background: var(--mk-card);
  --color: var(--mk-text);
  --border-color: var(--mk-border);
  --border-width: 1px;
  --border-style: solid;
  --padding-start: 10px;
  --padding-end: 10px;
}
.settingsBtn ion-icon { font-size: 1.15rem; }
.bible-plan-btn {
  margin-inline-start: auto !important;
  --background: linear-gradient(115deg, #423387, #244f76 60%, #216b72);
  --background-hover: #344f7c;
  --color: #fff;
  --padding-start: 12px;
  --padding-end: 12px;
  --box-shadow: 0 4px 12px #29236726;
  font-size: 0.86rem;
  font-weight: 750;
  letter-spacing: 0;
  text-transform: none;
}
.bible-plan-btn ion-icon { color: #ffe3a1; font-size: 1.1rem; }
.home-account-btn {
  --background: linear-gradient(110deg, #176773, #354e92);
  --background-hover: #285d84;
  --color: #fff;
  --padding-start: 11px;
  --padding-end: 11px;
  font-weight: 750;
  font-size: 0.88rem;
  letter-spacing: 0;
  text-transform: none;
}
.home-account-btn ion-icon { font-size: 1.12rem; }

.home.lang-en .text,
.home.lang-en .mini-body,
.home.lang-en .mini-list{
  text-align: left;
}
.home.lang-en .alignRight{ text-align: left; }

  /* =========================================================
     Cards
  ========================================================= */
  .card,
  .mini-card {
    background: var(--mk-card);
    border-radius: 18px;
    border: 1px solid var(--mk-border);
    box-shadow: var(--mk-shadow);
    font-weight: bold;
  }
  
  .home.theme-dark .card,
  .home.theme-dark .mini-card {
    background: rgba(255,255,255,0.06);
  }
  
  .card {
    padding: 20px 18px;
    margin: 12px 0;
    font-family:var(--mk-ui-font);  }
  
  .text {
    line-height: 2;
    color: var(--mk-text);

  white-space: pre-line;

  }
  /* Markdown content */
.md{
  white-space: normal; /* لأن marked بيطلع <p> */
}

.md p{
  margin: 0 0 12px;
}

.md p:last-child{
  margin-bottom: 0;
}

.md strong{
  font-weight: 1000;
}

.md em{
  font-style: italic;
}

.md a{
  color: var(--mk-accent);
  font-weight: 900;
  text-decoration: underline;
}

.md ul, .md ol{
  margin: 10px 0;
  padding-right: 22px; /* RTL */
}

.md blockquote{
  margin: 10px 0;
  padding: 10px 12px;
  border-right: 4px solid var(--mk-accent);
  background: rgba(0,0,0,0.03);
  border-radius: 12px;
}

.home.theme-dark .md blockquote{
  background: rgba(255,255,255,0.06);
}

  .alignRight { text-align: right; }
  
  /* =========================================================
     Verse (gradient 28d6cc -> white)
  ========================================================= */
  .verse {
    border-radius: 18px;
    padding: 16px 44px;
    text-align: center;
    margin: 12px 0;
    position: relative;
    overflow: hidden;
  
    background: var(--mk-soft-grad);
    box-shadow: var(--mk-shadow-strong);
  }
  
  /* decorative quote but subtle */
  .verse::before {
    content: "“";
    position: absolute;
    top: -18px;
    right: 14px;
    font-size: 90px;
    opacity: 0.10;
    color: rgba(24,42,68,0.85);
    font-family: "Amiri", serif;
  }
  
  .verse-text {
    font-family: "Amiri", "Noto Naskh Arabic", serif;
    font-size: 24px;
    font-weight: 700;
    line-height: 2;
    color: #0b1f33; /* readable on white */
  }
  
  .verse-ref {
    margin-top: 6px;
    font-family: "Amiri", "Noto Naskh Arabic", serif;
    font-size: 16px;
    font-weight: 800;
    color: #061018;
  }
  
  /* Dark mode: keep it readable (same grad but text switches) */

  .home.theme-dark .verse-text { color: #061018; }
  .home.theme-dark .verse-ref { color: #061018; }
  .home.theme-dark .verse::before { color: rgba(6,16,24,0.8); }
  
  /* =========================================================
     Row cards (Bible + Agbia)
  ========================================================= */
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 12px;
  }
  
  .mini-card {
    padding: 14px 14px 16px;
    text-align: center;
  }
  
  .mini-click {
    width: 100%;
    cursor: pointer;
  }
  .emptyMsg {
  opacity: 0.7;
  font-size: 18px;
}

.verse-empty {
  font-size: 18px;
  font-weight: 700;
  color: #061018;
}
.home.theme-dark .verse-empty {
  color: #061018;
}

  .mini-card.mini-click{
    display: flex;
    flex-direction: column;
    justify-content: flex-sart;
    gap: 10px;
  }
  .mini-card.mini-click:active { transform: translateY(1px); }
  
  /* “متى 2” */
  .mini-sub {
    margin-top: 2px;
    font-size: 16px;
    font-weight: 800;
    opacity: 0.9;
    color: var(--mk-text);
  }
  
  /* optional pill styling */
  .bible-pill{
    background:
      radial-gradient(360px 120px at 20% 0%, rgba(32,178,170,0.38), transparent 65%),
      linear-gradient(135deg, #20b2aa, #0f2238);
    color:#fff;
    font-weight: 900;
    border-radius: 14px;
    padding: 10px 18px;
    font-size: 20px;
    display: inline-block;
    margin-bottom: 12px;
    width: 90%;
    margin-inline: auto;
    font-family:var(--mk-ui-font);
  }
  
  /* chapter title line */
  .mini-title{
    color: var(--mk-accent);
    font-size: 18px;
    font-weight: 900;
    line-height: 1.35;
    margin-top: 2px;
    font-family:var(--mk-ui-font);
  }
  .disabledCard {
  opacity: 0.7;
  cursor: default;
}

  /* list */
  .mini-list{
    margin-top: 8px;
    padding: 0;
    list-style: none;
    text-align: right;
    font-size: 15px;
    line-height: 1.85;
    color: var(--mk-text);
    font-family:var(--mk-ui-font);  }
  
  .mini-list li{
    position: relative;
    padding-right: 18px;
    margin: 6px 0;
    opacity: 0.95;
  }
  .mini-list li::before{
    content: "•";
    position: absolute;
    right: 0;
    top: 0;
    font-weight: 900;
    color: var(--mk-accent);
    opacity: 0.9;
  }
  
  .mini-body {
    font-size: 19px;
    line-height: 2;
    margin-top: 10px;
    color: var(--mk-text);
    padding:10px;
    font-family:var(--mk-ui-font);  }
  .mini-author {
    margin-top: 8px;
    font-weight: 900;
    color: var(--mk-danger);
    font-family: "Amiri", "Noto Naskh Arabic", serif;
    font-size:20px
  }

  .liturgy-quote figure { margin: 6px 0 0; }
  .liturgy-quote-mark {
    display: block;
    height: 1.75rem;
    color: var(--mk-accent);
    font: 700 3rem/1 Georgia, serif;
  }
  .home .daily-quote {
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
    text-align: center;
    white-space: pre-line;
    font-weight: 500;
  }
  
.text.alignRight {
    text-align: justify;
}
  /* =========================================================
     Training (gradient 28d6cc -> white)
  ========================================================= */
  .training {
    margin-top: 16px;
    padding: 18px 16px 22px;
    border-radius: 18px;
    text-align: center;
    position: relative;
    overflow: hidden;
  
    background: var(--mk-soft-grad);
    box-shadow: var(--mk-shadow-strong);
  }
  
  /* subtle decoration */

  .disabledSaint {
  cursor: default;
  opacity: 0.65;
  filter: grayscale(0.1);
}

.saint.clickable {
  cursor: pointer;
}

.saint:not(.clickable) {
  pointer-events: none; /* extra safety */
}

  .training-pill{
    color: #20b2aa;
    font-weight: 900;
    border-radius: 14px;
    padding: 8px 18px;
    font-size: 20px;
    display: inline-block;
    margin-bottom: 12px;
    font-family:var(--mk-ui-font);

  }
  .training-pill{
    color: #20b2aa;
    font-weight: 900;
    border-radius: 14px;
    padding: 8px 18px;
    font-size: 20px;
    display: inline-block;
    margin-bottom: 12px;

  }
  .card-title{
    color: #20b2aa;
    font-weight: 900;
    border-radius: 14px;
    padding: 8px 18px;
    font-size: 20px;
    display: inline-block;
    text-align: center;
    width:100%;
    font-family:var(--mk-ui-font);

  }
  .training-text{
    font-size: 20px;
    line-height: 2;
    font-weight: 900;
    color: #0b1f33;
    text-align:center;
    font-family:var(--mk-ui-font);  }
  
  /* Dark mode for training */

  .home.theme-dark .training-text { color: #061018; }
  .home.theme-dark .training-pill {
    color: #061018;

  }
  .home.theme-dark .training::before { color: rgba(6,16,24,0.8); }
  
  /* =========================================================
     Misc
  ========================================================= */
  .space { height: 24px; }
  
  .hint {
    margin-top: 12px;
    font-size: 14px;
    opacity: 0.8;
    text-align: center;
  }
  
  /* Settings rows */
  .settingsRow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid rgba(0,0,0,0.08);
  }
  .home.theme-dark .settingsRow {
    border-bottom-color: rgba(255,255,255,0.12);
  }
  .settingsLabel { font-weight: 800; }
  
  .rangeWrap {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 220px;
  }
  .rangeValue {
    font-weight: 800;
    min-width: 48px;
    text-align: left;
  }
  
  /* Burger */
  .burgerBtn{
  position: absolute;
  top: 0;        /* بدل -4 */
  left: 0;
  z-index: 5;    /* أعلى من الباقي */
  color: #fff;
  background:#0f1b2f;
  border-radius: 12px;
  backdrop-filter: blur(8px);
  padding: 6px;
}

  .home.theme-dark .burgerBtn{
    background: rgba(0,0,0,0.30);
  }
  
  /* Share btn (you had opacity:0 — keeping your behavior) */
  .shareBtn{
    opacity: 1;
    position: absolute;
    top: 4px;
    left: 0px;
    color: var(--mk-text);
    background: transparent;
    border-radius: 12px;
  }
  .home.theme-dark .shareBtn{
    background: rgba(0,0,0,0.30);
  }
  
  /* ActionSheet center */
  :deep(ion-action-sheet.share-sheet .action-sheet-wrapper),
  :deep(.share-sheet .action-sheet-wrapper),
  :deep(.share-sheet .action-sheet-container),
  :deep(.share-sheet .action-sheet-group),
  :deep(.share-sheet .action-sheet-button) {
    text-align: center !important;
  }
  :deep(.share-sheet .action-sheet-button) { justify-content: center !important; }
  :deep(.share-sheet .action-sheet-button .action-sheet-button-inner),
  :deep(.share-sheet .action-sheet-button-inner) {
    justify-content: center !important;
  }
  :deep(.share-sheet .action-sheet-title),
  :deep(.share-sheet .action-sheet-header) {
    text-align: center !important;
  }
  :deep(ion-content.content){
  --padding-bottom: calc(16px + 72px + env(safe-area-inset-bottom));
}

  /* Skeleton alignment (RTL friendly) */
  .skeleton{
    margin: 10px 0;
    width: 100%;
  }
  .skeleton-line{
    margin-right: 0;
    margin-left: auto;
  }
  .skeleton-line.short{
    width: 60%;
    margin-right: 0;
    margin-left: auto;
  }
  
  .home.theme-light .skeleton,
  .home.theme-light .skeleton-line{
    background: linear-gradient(90deg, rgba(0,0,0,0.06), rgba(0,0,0,0.10), rgba(0,0,0,0.06));
  }
  
  @keyframes sk{
    0%{ filter: brightness(1); }
    50%{ filter: brightness(1.25); }
    100%{ filter: brightness(1); }
  }
  .titleSk{ height: 44px; width: 100%; border-radius: 18px; }
  
  .capture-clone {
    position: fixed;
    top: 0;
    left: 0;
    z-index: -1;
    pointer-events: none;
  }
  .storesSoon{
  margin: 18px 0 6px;
  text-align: center;
  padding: 16px 14px;
  border-radius: 18px;

}

.storesTitle{
  font-family: var(--mk-ui-font);
  font-size: 18px;
  font-weight: 900;
  margin-bottom: 10px;
  color: var(--mk-text);
}

.storesRow{
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.storeBadge{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  padding: 8px 10px;
  background: rgba(0,0,0,0.03);
  border: 1px solid rgba(0,0,0,0.06);
}
.announcement-card.hasOccasional{
  position: relative;
  cursor: pointer;

  background:linear-gradient(-45deg, rgb(0 142 135 / 31%), rgb(32 38 178 / 31%), rgb(0 146 146 / 29%), rgb(224 165 18 / 36%));
  background-size: 300% 300%;
  animation: occasionalGlow 14s ease-in-out infinite;

  color: var(--mk-text);
  box-shadow: -2px 0px 20px 0px rgba(0,147,255,0.28);
}

@keyframes occasionalGlow {
  0%   { background-position: 0% 50%; }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* Dark mode */
.home.theme-dark .announcement-card.hasOccasional{
  background: linear-gradient(
    -45deg,
    rgba(40,214,204,0.28),
    rgba(32,178,170,0.22),
    rgba(255,255,255,0.08),
    rgba(40,214,204,0.28)
  );
  background-size: 300% 300%;
  animation: occasionalGlowDark 16s ease-in-out infinite;

  border-color: rgba(40,214,204,0.35);
  color: var(--mk-text);
  box-shadow: 0 0 24px rgba(40,214,204,0.22);
}

@keyframes occasionalGlowDark {
  0%   { background-position: 0% 50%; }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* Press feedback */
.announcement-card.hasOccasional:active{
  transform: translateY(1px);
}

.home.theme-dark .storeBadge{
  background: rgba(255,255,255,0.06);
  border-color: rgba(255,255,255,0.12);
}
/* ===== Reactions – Spiritual Glow ===== */

.reactRow{
  display:flex;
  justify-content:center;
  margin-top: 12px;
}

/* Base button */
.heartBtn{
  appearance:none;
  border: 1px solid rgba(0,0,0,0.10);
  background: rgba(255,255,255,0.55);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  padding: 10px 14px;
  border-radius: 16px;
  display:inline-flex;
  align-items:center;
  gap:10px;
  cursor:pointer;
  font-weight: 900;
  font-size: 14px;
  color: var(--mk-text);
  box-shadow: 0 10px 24px rgba(0,0,0,0.10);
  transition:
    box-shadow 0.35s ease,
    transform 0.18s ease,
    border-color 0.35s ease;
}

.home.theme-dark .heartBtn{
  border-color: rgba(255,255,255,0.14);
  background: rgba(0,0,0,0.18);
  box-shadow: 0 10px 24px rgba(0,0,0,0.45);
}

/* ===== ACTIVE (glow) ===== */
.heartBtn.active{
  border-color: rgba(40,214,204,0.45);
  box-shadow:
    0 0 0 2px rgba(40,214,204,0.12),
    0 12px 28px rgba(40,214,204,0.28),
    0 0 18px rgba(40,214,204,0.25);

  animation: heartGlow 3.6s ease-in-out infinite;
  background: #cdfffc;
}

/* Dark mode glow tuning */
.home.theme-dark .heartBtn.active{
  box-shadow:
    0 0 0 2px rgba(40,214,204,0.18),
    0 14px 32px rgba(40,214,204,0.35),
    0 0 22px rgba(40,214,204,0.30);
}

/* Count pill */
.heartBtn .count{
  background: rgba(32,178,170,0.18);
  border: 1px solid rgba(32,178,170,0.28);
  padding: 2px 8px;
  border-radius: 999px;
}

.home.theme-dark .heartBtn .count{
  background: rgba(40,214,204,0.14);
  border-color: rgba(40,214,204,0.22);
}

/* Press feedback */
.heartBtn:active{
  transform: scale(0.96);
}

/* ===== Animations ===== */

/* slow breathing glow */
@keyframes heartGlow {
  0%{
    box-shadow:
      0 0 0 2px rgba(40,214,204,0.10),
      0 10px 22px rgba(40,214,204,0.22),
      0 0 14px rgba(40,214,204,0.18);
  }
  50%{
    box-shadow:
      0 0 0 4px rgba(40,214,204,0.18),
      0 16px 34px rgba(40,214,204,0.38),
      0 0 26px rgba(40,214,204,0.32);
  }
  100%{
    box-shadow:
      0 0 0 2px rgba(40,214,204,0.10),
      0 10px 22px rgba(40,214,204,0.22),
      0 0 14px rgba(40,214,204,0.18);
  }
}

.storeBadge img{
  height: 44px;
  width: auto;
  display: block;
}
:deep(.md .mkSpecial){
  font-weight: 900;
  font-style: italic;
  color: #1ea19a;
}
:deep(.md .mkSpecial.dash){
    color: #ff8636;
}
/* ++ */
:deep(.md .mkSpecial.plus)::before{
  content: "+ ";
  font-weight: 900;
}

/* -- */
:deep(.md .mkSpecial.dash)::before{
  content: "— ";
  font-weight: 900;
}

.md li{
  margin: 6px 0;
}
/* ===== capture mode (LOCAL) ===== */
.capture.home.mk-capturing .mkNoCapture{
  display: none !important;
}
.home.mk-capturing .shareable .text { font-size: calc(24px * var(--mk-fontScale)); }
.home.mk-capturing .shareable .verse-text { font-size: calc(26px * var(--mk-fontScale)); }
.home.mk-capturing .shareable .training-text { font-size: calc(22px * var(--mk-fontScale)); }

/* ============================
   EN overrides (MUST be last)
============================ */
.home.lang-en{
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
}

/* أي عنصر كان متثبت له خط عربي → نعمل override في EN */
.home.lang-en .brand,
.home.lang-en .title,
.home.lang-en .mini-head,
.home.lang-en .storesTitle,
.home.lang-en .training-pill,
.home.lang-en .card-title{
  font-family: "Merriweather", serif !important;
}

.home.lang-en .dates,
.home.lang-en .text,
.home.lang-en .mini-body,
.home.lang-en .mini-list,
.home.lang-en .training-text,
.home.lang-en .verse-text,
.home.lang-en .verse-ref,
.home.lang-en .announcement-card,
.home.lang-en .settingsLabel,
.home.lang-en .hint{
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif !important;
}

/* Coptic meaning in EN */
.home.lang-en :deep(.coptic .meaning-word){
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif !important;
  font-weight: 700;
}

/* EN alignment */
.home.lang-en .alignRight{ text-align: left; }
.home.lang-en .mini-list{ text-align: left; }
.home.lang-en .mini-list li{
  padding-right: 0;
  padding-left: 18px;
}
.home.lang-en .training-text.alignRight {
    text-align: center!important;
}
.home.lang-en .mini-list li::before{
  right: auto;
  left: 0;
}


/* Titles can use Merriweather */
.home.lang-en .coptic-title,
.home.lang-en .srTitle,
.home.lang-en .card-title {
  font-family: "Merriweather", serif;
}
.announcement-card{
  white-space: pre-line;
}
/* Fine-tuning some elements */
.home.lang-en .meaning-word {
  font-family: "Inter", sans-serif;
  font-weight: 600;
}

.home.lang-en .srHeroTitle {
  font-family: "Merriweather", serif;
  font-weight: 700;
}
.audioCtaWrap{
  margin-top: 10px;
  display:flex;
  justify-content:center;
}

.audioPill{
  position: relative;
  display:inline-flex;
  align-items:center;
  gap:10px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(0,0,0,0.10);
  background:
    radial-gradient(520px 140px at 20% 0%, rgba(40,214,204,0.22), transparent 62%),
    rgba(255,255,255,0.70);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  font-family: var(--mk-ui-font);
  color: var(--mk-text);
  font-weight: 1000;
  box-shadow:
    0 10px 24px rgba(0,0,0,0.10),
    0 0 0 2px rgba(40,214,204,0.08);
  cursor:pointer;

  transition: transform .16s ease, box-shadow .25s ease, border-color .25s ease;
}

.home.theme-dark .audioPill{
  border-color: rgba(255,255,255,0.14);
  background:
    radial-gradient(520px 140px at 20% 0%, rgba(40,214,204,0.18), transparent 62%),
    rgba(0,0,0,0.22);
  box-shadow:
    0 14px 30px rgba(0,0,0,0.50),
    0 0 0 2px rgba(40,214,204,0.10);
}

.audioPill:hover{
  border-color: rgba(40,214,204,0.30);
  box-shadow:
    0 12px 28px rgba(0,0,0,0.12),
    0 0 0 3px rgba(40,214,204,0.12),
    0 0 18px rgba(40,214,204,0.18);
}

.audioPill:active{ transform: scale(0.98); }

.audioPillIcon{
  font-size: 18px;
  line-height: 1;
}

.audioPillText{
  font-size: 14px;
  letter-spacing: 0;
}

.audioPillDur{
  font-size: 12px;
  opacity: 0.85;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(0,0,0,0.10);
  background: rgba(0,0,0,0.03);
}

.home.theme-dark .audioPillDur{
  border-color: rgba(255,255,255,0.16);
  background: rgba(255,255,255,0.06);
}

.audioPillArrow{
  margin-inline-start: 2px;
  font-size: 18px;
  opacity: 0.65;
  transform: translateY(-1px);
}
.audioPill{
  animation: audioBreath 4.6s ease-in-out infinite;
}

@keyframes audioBreath{
  0%,100%{
    box-shadow:
      0 10px 24px rgba(0,0,0,0.10),
      0 0 0 2px rgba(40,214,204,0.08);
  }
  50%{
    box-shadow:
      0 14px 30px rgba(0,0,0,0.12),
      0 0 0 4px rgba(40,214,204,0.14),
      0 0 22px rgba(40,214,204,0.18);
  }
}

.home.theme-dark .audioCtaDur{
  border-color: rgba(255,255,255,0.16);
  background: rgba(255,255,255,0.06);
}

.home.theme-dark .audioCtaDur{
  border-color: rgba(255,255,255,0.16);
  background: rgba(255,255,255,0.06);
}

  /* =========================================================
     Mobile
  ========================================================= */
  @media (max-width: 560px){
  .row{ grid-template-columns: 1fr !important; }
}

  @media (max-width: 420px) {
  .title { font-size: calc(34px * var(--mk-fontScale)); }
  .row { grid-template-columns: 1fr; }
}
.shareable{
  position: relative; /* needed for absolute share button */
}

.sectionShareBtn{
  position: absolute;
  z-index: 5;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: #fff;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 10px 22px rgba(0,0,0,0.10);
  color: var(--mk-text);
  opacity: 0.95;
  left: 40px;
  bottom: 20px;
  color: #061018;
}
.home.lang-ar .sectionShareBtn{
  left: 40px;
  right: auto;
}

.home.lang-en .sectionShareBtn{
  right: 20px;
  left: auto;
}

.home.theme-dark .sectionShareBtn{
  background: rgba(0,0,0,0.30);
  box-shadow: 0 10px 22px rgba(0,0,0,0.45);
  color: #fff;
}
/* ✅ ShareShot (painted, invisible) for native section share */
.shareShotWrap{
  position: fixed;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  z-index: -1;
}

.shareShot{
  width: 900px;
  padding: 22px;
  border-radius: 22px;
  background: #ffffff;
  color: #0b1f33;
  border: 1px solid rgba(0,0,0,0.10);
  box-shadow: 0 18px 48px rgba(0,0,0,0.18);
  font-family: var(--mk-ui-font);
}

.shotTop{
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  gap:12px;
  margin-bottom: 14px;
}
.shotTitle{ font-size: 22px; font-weight: 1000; }
.shotDate{
  font-size: 13px;
  font-weight: 900;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(0,0,0,0.04);
  border: 1px solid rgba(0,0,0,0.08);
}

.shotBody .md { font-size: 22px; }
.shotHeading{
  font-weight: 1000;
  margin: 6px 0 10px;
  font-size: 20px;
}

.shotVerse{
  font-family: "Amiri", serif;
  font-size: 30px;
  line-height: 1.9;
  font-weight: 700;
  text-align: center;
}
.shotVerseRef{
  margin-top: 8px;
  text-align: center;
  font-weight: 900;
}

.shotTraining{
  font-size: 24px;
  font-weight: 900;
  line-height: 1.9;
}

.shotFooter{
  margin-top: 16px;
  display:flex;
  justify-content:space-between;
  gap:10px;
  font-weight: 1000;
  font-size: 14px;
  opacity: 0.9;
}
.shotSmall{ opacity: 0.75; font-weight: 900; }
/* =========================
   Bottom Mini Player (Daily Audio)
========================= */
.mkMiniPlayer{
  position: fixed;
  left: 10px;
  right: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 9999;

  transform: translateY(120%);
  opacity: 0;
  pointer-events: none;
  transition: transform .22s ease, opacity .22s ease;
}

.mkMiniPlayer.open{
  transform: translateY(0);
  opacity: 1;
  pointer-events: auto;
}

.mkMiniInner{
  border-radius: 22px;
  border: 1px solid var(--mk-border);
  background:
    radial-gradient(700px 250px at 15% 0%, rgba(31,182,170,0.16), transparent 62%),
    linear-gradient(135deg, rgba(255,255,255,0.94), rgba(255,255,255,0.70));
  box-shadow: var(--mk-shadow-strong);
  backdrop-filter: blur(10px);
  overflow: hidden;
  padding: 12px 12px 10px;
}

.home.theme-dark .mkMiniInner{
  background:
    radial-gradient(700px 250px at 15% 0%, rgba(31,182,170,0.14), transparent 62%),
    linear-gradient(135deg, rgba(12,18,26,0.92), rgba(12,18,26,0.78));
  border-color: rgba(255,255,255,0.14);
}

.mkMiniHead{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.mkMiniMeta{ min-width: 0; }

.mkMiniTitle{
  font-weight: 1000;
  color: var(--mk-text);
  font-family: var(--mk-ui-font);
  font-size: 15px;
}

.mkMiniSub{
  margin-top: 2px;
  font-size: 12px;
  font-weight: 900;
  color: var(--mk-text);
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mkMiniClose{
  width: 38px;
  height: 38px;
  border-radius: 14px;
  border: 1px solid var(--mk-border);
  background: rgba(0,0,0,0.03);
  color: var(--mk-text);
  font-weight: 1000;
  cursor: pointer;
}

.home.theme-dark .mkMiniClose{
  background: rgba(255,255,255,0.08);
  border-color: rgba(255,255,255,0.16);
}

/* Native audio controls */
.mkAudioPlayer{
  width: 100%;
  height: 44px;
  border-radius: 14px;
  overflow: hidden;
  outline: none;
}

.mkAudioErr{
  margin-top: 8px;
  font-weight: 900;
  color: var(--mk-danger, #e23b3b);
  font-size: 13px;
}

/* Spacer */
.mkPlayerSpacer{
  height: 0px;
  transition: height .2s ease;
}
.conferenceHomeBtnWrap {
  display: flex;
  justify-content: center;
  margin: 12px 0 4px;
}

.conferenceHomeBtn {
  border: 0;
  border-radius: 999px;
  padding: 10px 18px;
  font-family: inherit;
  font-weight: 800;
  font-size: 14px;
  background: #8b2f2f;
  color: white;
  box-shadow: 0 8px 18px rgba(0,0,0,0.14);
}

.conferenceHomeBtn:active {
  transform: scale(0.97);
}
  </style>
