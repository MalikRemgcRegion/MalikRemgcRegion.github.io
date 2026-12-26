// ==UserScript==
// @name         Account Tracker (rrgc) userscript
// @namespace    https://malikremgcregion.github.io/
// @version      0.20
// @description  Annotates Steam-Tracker and SteamDB badge ranking tables with unified store region history and links to Account Tracker profiles.
// @author       rrgc
// @match        https://steam-tracker.com/ranking/apps*
// @match        https://steamdb.info/badge/13/*
// @connect      malikremgcregion.github.io
// @connect      raw.githubusercontent.com
// @icon         https://malikremgcregion.github.io/favicon.svg
// @require      https://ajax.googleapis.com/ajax/libs/jquery/3.7.1/jquery.min.js
// @grant        GM_xmlhttpRequest
// @downloadURL  https://malikremgcregion.github.io/rrgc.user.js
// @updateURL    https://malikremgcregion.github.io/rrgc.user.js
// ==/UserScript==

(function () {
    'use strict';

    const SITE_BASE = 'https://malikremgcregion.github.io';
    const PRIMARY_DB_URL = `${SITE_BASE}/db/db.json`;
    const FALLBACK_DB_URL = 'https://raw.githubusercontent.com/MalikRemgcRegion/MalikRemgcRegion.github.io/main/db/db.json';

    const COUNTRIES = [
        { value: 'Country', text: 'Country' },
        { value: 'US', text: 'United States' },
        { value: 'CA', text: 'Canada' },
        { value: 'AF', text: 'Afghanistan' },
        { value: 'AX', text: 'Aland Islands' },
        { value: 'AL', text: 'Albania' },
        { value: 'DZ', text: 'Algeria' },
        { value: 'AS', text: 'American Samoa' },
        { value: 'AD', text: 'Andorra' },
        { value: 'AO', text: 'Angola' },
        { value: 'AI', text: 'Anguilla' },
        { value: 'AQ', text: 'Antarctica' },
        { value: 'AG', text: 'Antigua & Barbuda' },
        { value: 'AR', text: 'Argentina' },
        { value: 'AM', text: 'Armenia' },
        { value: 'AW', text: 'Aruba' },
        { value: 'AU', text: 'Australia' },
        { value: 'AT', text: 'Austria' },
        { value: 'AZ', text: 'Azerbaijan' },
        { value: 'BS', text: 'Bahamas' },
        { value: 'BH', text: 'Bahrain' },
        { value: 'BD', text: 'Bangladesh' },
        { value: 'BB', text: 'Barbados' },
        { value: 'BY', text: 'Belarus' },
        { value: 'BE', text: 'Belgium' },
        { value: 'BZ', text: 'Belize' },
        { value: 'BJ', text: 'Benin' },
        { value: 'BM', text: 'Bermuda' },
        { value: 'BT', text: 'Bhutan' },
        { value: 'BO', text: 'Bolivia' },
        { value: 'BQ', text: 'Bonaire, Sint Eustatius and Saba' },
        { value: 'BA', text: 'Bosnia and Herzegovina' },
        { value: 'BW', text: 'Botswana' },
        { value: 'BV', text: 'Bouvet Island' },
        { value: 'BR', text: 'Brazil' },
        { value: 'IO', text: 'British Indian Ocean Territory' },
        { value: 'VG', text: 'British Virgin Islands' },
        { value: 'BN', text: 'Brunei Darussalam' },
        { value: 'BG', text: 'Bulgaria' },
        { value: 'BF', text: 'Burkina Faso' },
        { value: 'BI', text: 'Burundi' },
        { value: 'KH', text: 'Cambodia' },
        { value: 'CM', text: 'Cameroon' },
        { value: 'CV', text: 'Cape Verde' },
        { value: 'KY', text: 'Cayman Islands' },
        { value: 'CF', text: 'Central African Republic' },
        { value: 'TD', text: 'Chad' },
        { value: 'CL', text: 'Chile' },
        { value: 'CN', text: 'China' },
        { value: 'CX', text: 'Christmas Island' },
        { value: 'CC', text: 'Cocos (Keeling) Islands' },
        { value: 'CO', text: 'Colombia' },
        { value: 'KM', text: 'Comoros' },
        { value: 'CG', text: 'Congo' },
        { value: 'CD', text: 'Congo, Democratic Republic of the' },
        { value: 'CK', text: 'Cook Islands' },
        { value: 'CR', text: 'Costa Rica' },
        { value: 'CI', text: "Cote D'ivoire (Ivory Coast)" },
        { value: 'HR', text: 'Croatia' },
        { value: 'CU', text: 'Cuba' },
        { value: 'CW', text: 'Curacao' },
        { value: 'CY', text: 'Cyprus' },
        { value: 'CZ', text: 'Czech Republic' },
        { value: 'DK', text: 'Denmark' },
        { value: 'DJ', text: 'Djibouti' },
        { value: 'DM', text: 'Dominica' },
        { value: 'DO', text: 'Dominican Republic' },
        { value: 'EC', text: 'Ecuador' },
        { value: 'EG', text: 'Egypt' },
        { value: 'SV', text: 'El Salvador' },
        { value: 'GQ', text: 'Equatorial Guinea' },
        { value: 'ER', text: 'Eritrea' },
        { value: 'EE', text: 'Estonia' },
        { value: 'ET', text: 'Ethiopia' },
        { value: 'FK', text: 'Falkland Islands (Malvinas)' },
        { value: 'FO', text: 'Faroe Islands' },
        { value: 'FJ', text: 'Fiji' },
        { value: 'FI', text: 'Finland' },
        { value: 'FR', text: 'France' },
        { value: 'GF', text: 'French Guiana' },
        { value: 'PF', text: 'French Polynesia' },
        { value: 'TF', text: 'French Southern Territories' },
        { value: 'GA', text: 'Gabon' },
        { value: 'GM', text: 'Gambia' },
        { value: 'GE', text: 'Georgia' },
        { value: 'DE', text: 'Germany' },
        { value: 'GH', text: 'Ghana' },
        { value: 'GI', text: 'Gibraltar' },
        { value: 'GR', text: 'Greece' },
        { value: 'GL', text: 'Greenland' },
        { value: 'GD', text: 'Grenada' },
        { value: 'GP', text: 'Guadeloupe' },
        { value: 'GU', text: 'Guam' },
        { value: 'GT', text: 'Guatemala' },
        { value: 'GG', text: 'Guernsey' },
        { value: 'GN', text: 'Guinea' },
        { value: 'GW', text: 'Guinea-Bissau' },
        { value: 'GY', text: 'Guyana' },
        { value: 'HT', text: 'Haiti' },
        { value: 'HM', text: 'Heard & McDonald Islands' },
        { value: 'HN', text: 'Honduras' },
        { value: 'HK', text: 'Hong Kong' },
        { value: 'HU', text: 'Hungary' },
        { value: 'IS', text: 'Iceland' },
        { value: 'IN', text: 'India' },
        { value: 'ID', text: 'Indonesia' },
        { value: 'IQ', text: 'Iraq' },
        { value: 'IE', text: 'Ireland' },
        { value: 'IR', text: 'Iran' },
        { value: 'IM', text: 'Isle of Man' },
        { value: 'IL', text: 'Israel' },
        { value: 'IT', text: 'Italy' },
        { value: 'JM', text: 'Jamaica' },
        { value: 'JP', text: 'Japan' },
        { value: 'JE', text: 'Jersey' },
        { value: 'JO', text: 'Jordan' },
        { value: 'KZ', text: 'Kazakhstan' },
        { value: 'KE', text: 'Kenya' },
        { value: 'KI', text: 'Kiribati' },
        { value: 'KP', text: "Korea, Democratic People's Republic of" },
        { value: 'KR', text: 'Korea, Republic of' },
        { value: 'XK', text: 'Kosovo' },
        { value: 'KW', text: 'Kuwait' },
        { value: 'KG', text: 'Kyrgyzstan' },
        { value: 'LA', text: 'Laos' },
        { value: 'LV', text: 'Latvia' },
        { value: 'LB', text: 'Lebanon' },
        { value: 'LS', text: 'Lesotho' },
        { value: 'LR', text: 'Liberia' },
        { value: 'LY', text: 'Libya' },
        { value: 'LI', text: 'Liechtenstein' },
        { value: 'LT', text: 'Lithuania' },
        { value: 'LU', text: 'Luxembourg' },
        { value: 'MO', text: 'Macau' },
        { value: 'MK', text: 'North Macedonia' },
        { value: 'MG', text: 'Madagascar' },
        { value: 'MW', text: 'Malawi' },
        { value: 'MY', text: 'Malaysia' },
        { value: 'MV', text: 'Maldives' },
        { value: 'ML', text: 'Mali' },
        { value: 'MT', text: 'Malta' },
        { value: 'MH', text: 'Marshall Islands' },
        { value: 'MQ', text: 'Martinique' },
        { value: 'MR', text: 'Mauritania' },
        { value: 'MU', text: 'Mauritius' },
        { value: 'YT', text: 'Mayotte' },
        { value: 'MX', text: 'Mexico' },
        { value: 'FM', text: 'Micronesia' },
        { value: 'MD', text: 'Moldova' },
        { value: 'MC', text: 'Monaco' },
        { value: 'MN', text: 'Mongolia' },
        { value: 'MS', text: 'Montserrat' },
        { value: 'ME', text: 'Montenegro' },
        { value: 'MA', text: 'Morocco' },
        { value: 'MZ', text: 'Mozambique' },
        { value: 'MM', text: 'Myanmar' },
        { value: 'NA', text: 'Namibia' },
        { value: 'NR', text: 'Nauru' },
        { value: 'NP', text: 'Nepal' },
        { value: 'NL', text: 'Netherlands' },
        { value: 'NC', text: 'New Caledonia' },
        { value: 'NZ', text: 'New Zealand' },
        { value: 'NI', text: 'Nicaragua' },
        { value: 'NE', text: 'Niger' },
        { value: 'NG', text: 'Nigeria' },
        { value: 'NU', text: 'Niue' },
        { value: 'NF', text: 'Norfolk Island' },
        { value: 'MP', text: 'Northern Mariana Islands' },
        { value: 'NO', text: 'Norway' },
        { value: 'OM', text: 'Oman' },
        { value: 'PK', text: 'Pakistan' },
        { value: 'PW', text: 'Palau' },
        { value: 'PS', text: 'Palestine' },
        { value: 'PA', text: 'Panama' },
        { value: 'PG', text: 'Papua New Guinea' },
        { value: 'PY', text: 'Paraguay' },
        { value: 'PE', text: 'Peru' },
        { value: 'PH', text: 'Philippines' },
        { value: 'PN', text: 'Pitcairn' },
        { value: 'PL', text: 'Poland' },
        { value: 'PT', text: 'Portugal' },
        { value: 'PR', text: 'Puerto Rico' },
        { value: 'QA', text: 'Qatar' },
        { value: 'RE', text: 'Reunion' },
        { value: 'RO', text: 'Romania' },
        { value: 'RU', text: 'Russia' },
        { value: 'RW', text: 'Rwanda' },
        { value: 'BL', text: 'Saint Barthelemy' },
        { value: 'LC', text: 'Saint Lucia' },
        { value: 'MF', text: 'Saint Martin (French part)' },
        { value: 'WS', text: 'Samoa' },
        { value: 'SM', text: 'San Marino' },
        { value: 'ST', text: 'Sao Tome & Principe' },
        { value: 'SA', text: 'Saudi Arabia' },
        { value: 'SN', text: 'Senegal' },
        { value: 'RS', text: 'Serbia' },
        { value: 'SC', text: 'Seychelles' },
        { value: 'SL', text: 'Sierra Leone' },
        { value: 'SG', text: 'Singapore' },
        { value: 'SX', text: 'Sint Maarten (Dutch part)' },
        { value: 'SK', text: 'Slovakia' },
        { value: 'SI', text: 'Slovenia' },
        { value: 'SB', text: 'Solomon Islands' },
        { value: 'SO', text: 'Somalia' },
        { value: 'ZA', text: 'South Africa' },
        { value: 'GS', text: 'South Georgia and the South Sandwich Islands' },
        { value: 'SS', text: 'South Sudan' },
        { value: 'ES', text: 'Spain' },
        { value: 'LK', text: 'Sri Lanka' },
        { value: 'SH', text: 'St. Helena' },
        { value: 'KN', text: 'St. Kitts and Nevis' },
        { value: 'PM', text: 'St. Pierre & Miquelon' },
        { value: 'VC', text: 'St. Vincent & the Grenadines' },
        { value: 'SD', text: 'Sudan' },
        { value: 'SR', text: 'Suriname' },
        { value: 'SJ', text: 'Svalbard & Jan Mayen Islands' },
        { value: 'SZ', text: 'Eswatini' },
        { value: 'SE', text: 'Sweden' },
        { value: 'CH', text: 'Switzerland' },
        { value: 'SY', text: 'Syria' },
        { value: 'TW', text: 'Taiwan' },
        { value: 'TJ', text: 'Tajikistan' },
        { value: 'TZ', text: 'Tanzania' },
        { value: 'TH', text: 'Thailand' },
        { value: 'TL', text: 'Timor-Leste' },
        { value: 'TG', text: 'Togo' },
        { value: 'TK', text: 'Tokelau' },
        { value: 'TO', text: 'Tonga' },
        { value: 'TT', text: 'Trinidad & Tobago' },
        { value: 'TN', text: 'Tunisia' },
        { value: 'TR', text: 'Turkey' },
        { value: 'TM', text: 'Turkmenistan' },
        { value: 'TC', text: 'Turks & Caicos Islands' },
        { value: 'TV', text: 'Tuvalu' },
        { value: 'UG', text: 'Uganda' },
        { value: 'UA', text: 'Ukraine' },
        { value: 'AE', text: 'United Arab Emirates' },
        { value: 'GB', text: 'United Kingdom' },
        { value: 'UM', text: 'United States Minor Outlying' },
        { value: 'VI', text: 'United States Virgin Islands' },
        { value: 'UY', text: 'Uruguay' },
        { value: 'UZ', text: 'Uzbekistan' },
        { value: 'VU', text: 'Vanuatu' },
        { value: 'VA', text: 'Vatican City' },
        { value: 'VE', text: 'Venezuela' },
        { value: 'VN', text: 'Vietnam' },
        { value: 'WF', text: 'Wallis & Futuna Islands' },
        { value: 'EH', text: 'Western Sahara' },
        { value: 'YE', text: 'Yemen' },
        { value: 'ZM', text: 'Zambia' },
        { value: 'ZW', text: 'Zimbabwe' }
    ];

    function fetchJson(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: 'GET',
                url,
                onload: (res) => {
                    if (res.status >= 200 && res.status < 300) {
                        try {
                            resolve(JSON.parse(res.responseText));
                        } catch (err) {
                            reject(err);
                        }
                    } else {
                        reject(new Error(`HTTP ${res.status}`));
                    }
                },
                onerror: () => reject(new Error('Network error'))
            });
        });
    }

    async function loadUnifiedDatabase() {
        try {
            return await fetchJson(PRIMARY_DB_URL);
        } catch {
            return fetchJson(FALLBACK_DB_URL);
        }
    }

    function extractSteamId(raw) {
        const match = String(raw || '').match(/7656119\d{10}/);
        return match ? match[0] : null;
    }

    function buildFlagHtml(isSteamDb, regionCode) {
        const code = String(regionCode || '').trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(code) || code === 'ZZ') return '';
        const lower = code.toLowerCase();
        const src = isSteamDb
            ? `https://steamdb.info/static/country/${lower}.svg`
            : `https://steam-tracker.com/images/cc16px/${lower}.png`;
        return `<img src="${src}" title="${code}" alt="${code}" class="flag" style="cursor:pointer;margin-right:2px;vertical-align:middle;">`;
    }

    function injectCountryDropdown(currentCc) {
        if ($('#countryDropdown').length) return;
        const headerCell = $('#main > div:nth-child(2) > table > thead > tr > th:nth-child(3)');
        if (!headerCell.length) return;

        const options = COUNTRIES.map((c) => {
            const selected = c.value === currentCc ? ' selected' : '';
            return `<option value="${c.value}"${selected}>${c.text}</option>`;
        }).join('');

        headerCell.append(` <select id="countryDropdown" aria-label="Filter by store region">${options}</select>`);
        $('#countryDropdown').on('change', function () {
            const val = String(this.value || '');
            const url = new URL(window.location.href);
            if (val && val !== 'Country') {
                url.searchParams.set('cc', val);
            } else {
                url.searchParams.delete('cc');
            }
            window.location.href = url.toString();
        });
    }

    function annotateRows(isSteamDb, accountMap, ccFilter) {
        let visibleRank = 0;

        jQuery('tr').each(function () {
            const $tr = jQuery(this);
            const rowId = $tr.prop('id') || '';
            const steamId = extractSteamId(rowId);
            if (!steamId) return;

            $tr.children('td').eq(2).css('width', '200px');

            const record = accountMap.get(steamId);
            if (!record) {
                $tr.hide();
                return;
            }

            const regions = Array.isArray(record.region) ? record.region : [];
            if (ccFilter) {
                if (!regions.includes(ccFilter)) {
                    $tr.hide();
                    return;
                }
                $tr.find('.rank').text(`#${++visibleRank}`);
            }

            const flags = regions
                .filter((r) => r && r !== 'ZZ')
                .map((r) => buildFlagHtml(isSteamDb, r))
                .join('');

            const profileUrl = `${SITE_BASE}/profile.html?id=${encodeURIComponent(steamId)}`;
            const linkHtml = `<a href="${profileUrl}" target="_blank" rel="noopener noreferrer" title="View in Account Tracker" style="margin-left:4px;font-size:11px;opacity:0.85;">↗</a>`;
            $tr.children('td').eq(2).html(`${flags}${linkHtml}`);
        });

        jQuery(document).on('click', '.flag', function () {
            const cc = String(jQuery(this).attr('title') || '').toUpperCase();
            if (!/^[A-Z]{2}$/.test(cc)) return;
            const url = new URL(window.location.href);
            url.searchParams.set('cc', cc);
            window.location.href = url.toString();
        });
    }

    const href = window.location.href;
    const isSteamDb = href.includes('steamdb.info');
    const isSteamTracker = href.includes('steam-tracker.com');
    if (!isSteamDb && !isSteamTracker) return;

    const params = new URLSearchParams(window.location.search);
    const rawCc = (params.get('cc') || '').trim().toUpperCase();
    const ccFilter = /^[A-Z]{2}$/.test(rawCc) ? rawCc : '';

    $(document).ready(async () => {
        injectCountryDropdown(ccFilter);
        try {
            const db = await loadUnifiedDatabase();
            if (!Array.isArray(db)) return;
            const accountMap = new Map(
                db
                    .filter((row) => row && row.id)
                    .map((row) => [String(row.id), row])
            );
            annotateRows(isSteamDb, accountMap, ccFilter);
        } catch (err) {
            console.warn('[Account Tracker userscript] Failed to load unified db:', err);
        }
    });
})();
