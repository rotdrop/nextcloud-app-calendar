/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { flushPromises, mount } from '@vue/test-utils'
import PropertySelectMultiple from '@/components/Editor/Properties/PropertySelectMultiple.vue'
import { classifyCategories, searchCategories } from '@/services/categoryService.ts'

vi.mock('@/services/categoryService.ts', () => ({
	searchCategories: vi.fn(),
	classifyCategories: vi.fn(),
}))

describe('components/Editor/Properties/PropertySelectMultiple', () => {
	beforeEach(() => {
		vi.clearAllMocks()
		classifyCategories.mockResolvedValue([])
	})

	it('shows remote category sources in separate groups with local defaults', () => {
		const options = PropertySelectMultiple.computed.options.call({
			remoteOptions: [
				{ label: 'Meeting', value: 'Meeting', source: 'collaborative' },
				{ label: 'Work', value: 'Work', source: 'custom' },
			],
			propModel: { options: [{ label: 'Personal', value: 'Personal' }] },
			selectionData: [{ label: 'Existing', value: 'Existing' }],
			customLabelBuffer: [],
			customLabelHeading: 'Custom Categories',
			collaborativeLabelHeading: 'Collaborative Tags',
		})

		expect(options).toEqual([
			{ label: 'Custom Categories', isGroupHeading: true, value: null },
			{ label: 'Existing', value: 'Existing' },
			{ label: 'Work', value: 'Work', source: 'custom' },
			{ label: 'Collaborative Tags', isGroupHeading: true, value: null },
			{ label: 'Meeting', value: 'Meeting', source: 'collaborative' },
			{ label: 'Standard Categories', isGroupHeading: true, value: null },
			{ label: 'Personal', value: 'Personal' },
		])
	})

	it('shows matching group headings while searching and keeps them after a selection', async () => {
		searchCategories.mockResolvedValue([
			{ label: 'Work meeting', value: 'Work meeting', source: 'custom' },
			{ label: 'Meeting', value: 'Meeting', source: 'collaborative' },
		])
		const wrapper = mount(PropertySelectMultiple, {
			attachTo: document.body,
			props: {
				coloredOptions: true,
				customLabelHeading: 'Custom Categories',
				collaborativeLabelHeading: 'Collaborative Tags',
				isReadOnly: false,
				propModel: {
					readableName: 'Categories',
					icon: 'Tag',
					options: [{ label: 'Personal', value: 'Personal' }],
				},
				value: [],
			},
		})
		const input = wrapper.find('input')
		await input.trigger('focus')
		await wrapper.find('.vs__dropdown-toggle').trigger('click')
		await input.setValue('meet')
		await new Promise((resolve) => setTimeout(resolve, 350))
		await flushPromises()

		expect(document.body.textContent).toContain('Custom Categories')
		expect(document.body.textContent).toContain('Collaborative Tags')
		expect(document.body.textContent).not.toContain('Standard Categories')

		const heading = [...document.querySelectorAll('.vs__dropdown-option')].find((item) => item.textContent.trim() === 'Custom Categories')
		heading.click()
		expect(wrapper.emitted('addSingleValue')).toBeUndefined()

		const option = [...document.querySelectorAll('.vs__dropdown-option')].find((item) => item.textContent.trim() === 'Work meeting')
		option.click()
		await flushPromises()
		await input.trigger('keydown', { keyCode: 40 })

		expect(input.element.value).toBe('meet')
		expect(document.body.textContent).toContain('Custom Categories')
		expect(document.body.textContent).toContain('Collaborative Tags')
		expect(wrapper.emitted('addSingleValue')).toEqual([['Work meeting']])

		await input.setValue('per')
		expect(document.body.textContent).toContain('Standard Categories')
		expect(document.body.textContent).toContain('Personal')
		expect(document.body.textContent).not.toContain('Collaborative Tags')

		await flushPromises()
		wrapper.unmount()
	})

	it('does not request suggestions for short search text', () => {
		const debouncedSearch = vi.fn()
		debouncedSearch.clear = vi.fn()
		const component = {
			searchQuery: '',
			searchRequestId: 0,
			remoteOptions: [],
			isLoadingSuggestions: false,
			debouncedSearch,
		}

		PropertySelectMultiple.methods.searchOptions.call(component, 'c')

		expect(debouncedSearch).not.toHaveBeenCalled()
		expect(component.remoteOptions).toEqual([])
	})

	it('keeps collaborative tags in their group after selecting and removing them', async () => {
		const collaborativeTag = { label: 'Meeting', value: 'Meeting', source: 'collaborative' }
		searchCategories.mockResolvedValue([collaborativeTag])
		const wrapper = mount(PropertySelectMultiple, {
			attachTo: document.body,
			props: {
				coloredOptions: true,
				customLabelHeading: 'Custom Categories',
				collaborativeLabelHeading: 'Collaborative Tags',
				isReadOnly: false,
				propModel: { readableName: 'Categories', icon: 'Tag', options: [] },
				value: [],
			},
		})
		const input = wrapper.find('input')
		await wrapper.find('.vs__dropdown-toggle').trigger('click')
		await input.setValue('meet')
		await new Promise((resolve) => setTimeout(resolve, 350))
		await flushPromises()

		const option = [...document.querySelectorAll('.vs__dropdown-option')].find((item) => item.textContent.trim() === 'Meeting')
		option.click()
		await flushPromises()
		await input.setValue('')

		expect(wrapper.vm.options).toEqual([
			{ label: 'Collaborative Tags', isGroupHeading: true, value: null },
			collaborativeTag,
		])

		wrapper.vm.unselectValue(collaborativeTag)
		expect(wrapper.vm.options).toEqual([
			{ label: 'Collaborative Tags', isGroupHeading: true, value: null },
			collaborativeTag,
		])

		await flushPromises()
		wrapper.unmount()
	})

	it('updates the group of an existing category when it matches a collaborative tag', async () => {
		const collaborativeTag = { label: 'Meeting', value: 'Meeting', source: 'collaborative' }
		searchCategories.mockResolvedValue([collaborativeTag])
		const component = {
			searchQuery: 'meet',
			searchRequestId: 1,
			selectionData: [{ label: 'Meeting', value: 'Meeting' }],
			customLabelBuffer: [{ label: 'Meeting', value: 'Meeting' }],
			remoteOptions: [],
			isLoadingSuggestions: false,
			applyCollaborativeOptions: PropertySelectMultiple.methods.applyCollaborativeOptions,
		}

		await PropertySelectMultiple.methods.loadCategorySuggestions.call(component, 'meet', 1)

		expect(component.selectionData).toEqual([collaborativeTag])
		expect(component.customLabelBuffer).toEqual([collaborativeTag])
	})

	it('classifies saved categories on load without searching events or loading standard categories', async () => {
		const collaborativeTag = { label: 'X', value: 'X', source: 'collaborative' }
		classifyCategories.mockResolvedValue([collaborativeTag])
		const wrapper = mount(PropertySelectMultiple, {
			props: {
				propModel: { readableName: 'Categories', icon: 'Tag', options: [{ label: 'Personal', value: 'Personal' }] },
				value: ['Personal', 'X', 'Local'],
				isReadOnly: false,
			},
		})
		await flushPromises()

		expect(classifyCategories).toHaveBeenCalledExactlyOnceWith(['X', 'Local'])
		expect(searchCategories).not.toHaveBeenCalled()
		expect(wrapper.vm.options).toContainEqual(collaborativeTag)
		const heading = wrapper.vm.options.findIndex((option) => option.label === 'Collaborative Tags')
		expect(wrapper.vm.options[heading + 1]).toEqual(collaborativeTag)
		expect(wrapper.emitted('addSingleValue')).toBeUndefined()
		wrapper.unmount()
	})

	it('does not classify categories in a read-only editor', async () => {
		const wrapper = mount(PropertySelectMultiple, {
			props: {
				propModel: { readableName: 'Categories', icon: 'Tag', options: [] },
				value: ['Meeting'],
				isReadOnly: true,
			},
		})
		await flushPromises()

		expect(classifyCategories).not.toHaveBeenCalled()
		wrapper.unmount()
	})

	it('classifies large selections in sequential bounded requests', async () => {
		const values = Array.from({ length: 51 }, (_, index) => `Category ${index}`)
		const component = {
			classificationRequestId: 0,
			isReadOnly: false,
			propModel: { options: [] },
			value: values,
			applyCollaborativeOptions: vi.fn(),
		}

		await PropertySelectMultiple.methods.classifySelectedCategories.call(component)

		expect(classifyCategories.mock.calls).toEqual([[values.slice(0, 50)], [values.slice(50)]])
	})

	it('ignores classification responses after the selected values change', async () => {
		let resolveClassification
		classifyCategories.mockImplementationOnce(() => new Promise((resolve) => {
			resolveClassification = resolve
		}))
		const component = {
			classificationRequestId: 0,
			isReadOnly: false,
			propModel: { options: [] },
			value: ['Meeting'],
			applyCollaborativeOptions: vi.fn(),
		}

		const pending = PropertySelectMultiple.methods.classifySelectedCategories.call(component)
		component.value = []
		await PropertySelectMultiple.methods.classifySelectedCategories.call(component)
		resolveClassification([{ label: 'Meeting', value: 'Meeting', source: 'collaborative' }])
		await pending

		expect(component.applyCollaborativeOptions).not.toHaveBeenCalled()
	})

	it('loads suggestions and discards stale responses', async () => {
		let resolveSearch
		let signal
		searchCategories.mockImplementation((query, abortSignal) => {
			signal = abortSignal
			return new Promise((resolve) => {
				resolveSearch = resolve
			})
		})
		const component = {
			searchQuery: 'meet',
			searchRequestId: 1,
			remoteOptions: [],
			isLoadingSuggestions: false,
			debouncedSearch: Object.assign(vi.fn(), { clear: vi.fn() }),
		}

		const pendingSearch = PropertySelectMultiple.methods.loadCategorySuggestions.call(component, 'meet', 1)
		PropertySelectMultiple.methods.searchOptions.call(component, 'meeting')
		resolveSearch([{ label: 'Meeting', value: 'Meeting', source: 'custom' }])
		await pendingSearch

		expect(component.remoteOptions).toEqual([])
		expect(component.isLoadingSuggestions).toBe(false)
		expect(signal.aborted).toBe(true)
	})
})
