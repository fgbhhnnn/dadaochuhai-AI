# Model Category Sidebar Browser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a chat-sidebar entry that lists model categories, opens a category browser page, and lets users open a model chat directly from a category card.

**Architecture:** Reuse the existing global model fetch and the already-added model category CRUD APIs. Add a small shared category data source so the chat sidebar can render categories without duplicating fetch logic, then create a lightweight category browser page under the app layout that filters the existing model list by `meta.category_id` and routes model clicks to `/?models=<id>`. Keep the existing chat page behavior intact.

**Tech Stack:** SvelteKit, Svelte stores, existing `getModels` / `getModelCategories` APIs, existing chat routing, Tailwind classes.

---

### Task 1: Add a shared category data source

**Files:**
- Modify: `src/lib/apis/models/index.ts`
- Modify: `src/lib/stores/index.ts`

- [ ] **Step 1: Add a reusable category fetch helper and type export**

```ts
export type ModelCategory = {
	id: string;
	user_id: string;
	name: string;
	description?: string | null;
	created_at: number;
	updated_at: number;
};

export const getModelCategories = async (token: string = '') => {
	// existing implementation stays, but this type becomes shared for UI consumers
};
```

- [ ] **Step 2: Add a writable store for categories**

```ts
import type { ModelCategory } from '$lib/apis/models';
export const modelCategories: Writable<ModelCategory[]> = writable([]);
```

- [ ] **Step 3: Run a type-only sanity check**

Run: `npm run check`
Expected: existing repo issues may remain, but the new imports/types must not introduce fresh module errors.

### Task 2: Load categories in the app shell

**Files:**
- Modify: `src/routes/(app)/+layout.svelte`

- [ ] **Step 1: Import the new store and fetch helper**

```ts
import { modelCategories } from '$lib/stores';
import { getModelCategories } from '$lib/apis/models';
```

- [ ] **Step 2: Fetch categories alongside models during app bootstrap**

```ts
const setCategories = async () => {
	modelCategories.set(await getModelCategories(localStorage.token).catch(() => []));
};

await Promise.all([
	setCategories().catch((e) => console.error('Failed to load categories:', e)),
	setModels().catch((e) => console.error('Failed to load models:', e)),
	setToolServers().catch((e) => console.error('Failed to load tool servers:', e))
]);
```

- [ ] **Step 3: Refresh categories whenever app state is reloaded**

```ts
if (value) {
	await initChatList();
	await setCategories().catch((e) => console.error('Failed to refresh categories:', e));
}
```

### Task 3: Add the sidebar category entry

**Files:**
- Modify: `src/lib/components/layout/Sidebar.svelte`

- [ ] **Step 1: Import the category store and routing helper**

```ts
import { modelCategories } from '$lib/stores';
```

- [ ] **Step 2: Add a new collapsible section under the existing sidebar content**

```svelte
{#if ($modelCategories ?? []).length > 0}
	<Folder
		id="sidebar-model-categories"
		bind:open={showModelCategories}
		className="px-2 mt-0.5"
		name={$i18n.t('Workspace Categories')}
		chevron={false}
		dragAndDrop={false}
	>
		<div class="mt-0.5 pb-1.5">
			{#each $modelCategories as category (category.id)}
				<a
					class="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-900 transition group text-sm"
					href={`/workspace/model-categories/${category.id}`}
					on:click={itemClickHandler}
					draggable="false"
				>
					<div class="flex-1 text-ellipsis line-clamp-1">{category.name}</div>
				</a>
			{/each}
		</div>
	</Folder>
{/if}
```

- [ ] **Step 3: Keep mobile behavior unchanged**

```ts
const itemClickHandler = async () => {
	selectedChatId = null;
	chatId.set('');
	if ($mobile) {
		showSidebar.set(false);
	}
	await tick();
};
```

### Task 4: Create the category browser route

**Files:**
- Add: `src/routes/(app)/workspace/model-categories/[id]/+page.svelte`
- Add: `src/routes/(app)/workspace/model-categories/+page.svelte`

- [ ] **Step 1: Implement the category browser page shell**

```svelte
<script lang="ts">
	import { onMount, getContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { getModels } from '$lib/apis';
	import { getModelCategories } from '$lib/apis/models';
	import { config, settings, models as allModels, modelCategories } from '$lib/stores';
	import { WEBUI_NAME, WEBUI_API_BASE_URL } from '$lib/constants';
	import { capitalizeFirstLetter } from '$lib/utils';

	const i18n = getContext('i18n');

	let loaded = false;
	let activeCategoryId = '';
	let categories = [];
	let filteredModels = [];

	onMount(async () => {
		categories = await getModelCategories(localStorage.token).catch(() => []);
		modelCategories.set(categories);
		await allModels.set(
			await getModels(
				localStorage.token,
				$config?.features?.enable_direct_connections && ($settings?.directConnections ?? null)
			)
		);
		loaded = true;
	});
</script>
```

- [ ] **Step 2: Filter models by `meta.category_id` and render cards**

```svelte
{#if loaded}
	<div class="flex gap-3">
		<div class="w-64 shrink-0">...categories...</div>
		<div class="flex-1 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
			{#each filteredModels as model (model.id)}
				<a href={`/?models=${encodeURIComponent(model.id)}`} class="rounded-2xl border p-4 hover:bg-gray-50 dark:hover:bg-gray-850 transition">
					<div class="font-medium">{model.name}</div>
					<div class="text-xs text-gray-500 line-clamp-2">{model?.meta?.description ?? model.id}</div>
				</a>
			{/each}
		</div>
	</div>
{/if}
```

- [ ] **Step 3: Add a fallback route for empty path**

```svelte
<script>
	import { goto } from '$app/navigation';
	onMount(() => goto('/workspace/models'));
</script>
```

### Task 5: Add translations and labels

**Files:**
- Modify: `src/lib/i18n/locales/en-US/translation.json`
- Modify: `src/lib/i18n/locales/zh-CN/translation.json`

- [ ] **Step 1: Add the new UI strings**

```json
"Workspace Categories": "工作空间分类",
"All Categories": "全部分类",
"No categories found": "未找到分类",
"No workspaces found in this category": "该分类下暂无工作空间",
"Open Chat": "打开聊天"
```

- [ ] **Step 2: Keep existing category CRUD strings intact**

```json
"Category": "分类",
"Category Name": "分类名称",
"Category Description": "分类描述"
```

### Task 6: Verify the end-to-end flow

**Files:**
- Test: no new unit test file required; verify through app runtime and build

- [ ] **Step 1: Build the frontend**

Run: `npm run build`
Expected: build passes.

- [ ] **Step 2: Smoke test the browser flow**

Run the app, open the sidebar, click a category, confirm the browser page lists models, click a card, confirm navigation lands on `/?models=<id>`.

- [ ] **Step 3: Confirm categories still manage correctly from `workspace/models/create`**

Open `/workspace/models/create`, create or edit a model with a category, then verify the category browser page shows that model under the selected category.
