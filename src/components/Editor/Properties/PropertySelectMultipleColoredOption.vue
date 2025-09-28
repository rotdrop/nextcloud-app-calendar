<!--
  - SPDX-FileCopyrightText: 2019 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
	<span class="property-select-multiple-colored-tag" :class="{ vs__selected: selected }">
		<div v-if="!isGroupLabel" class="property-select-multiple-colored-tag__color-indicator" :style="{ 'background-color': color }" />
		<span v-if="!isGroupLabel" class="property-select-multiple-colored-tag__label">{{ label }}</span>
		<span v-else class="property-select-multiple-colored-tag__group_label">{{ label }}</span>
		<div v-if="closeable" class="icon icon-close" @click="deselect" />
	</span>
</template>

<script>
import logger from '@/utils/logger.js'
import { uidToColor } from '@/utils/uidToColor.js'

export default {
	name: 'PropertySelectMultipleColoredOption',
	props: {
		option: {
			type: [String, Object],
			required: true,
		},

		closeable: {
			type: Boolean,
			default: false,
		},

		selected: {
			type: Boolean,
			default: false,
		},
	},

	emits: ['deselect'],
	computed: {
		isGroupLabel() {
			return typeof this.option !== 'string' && this.option.isGroupHeading
		},
		label() {
			const option = this.option
			logger.debug('Option render', { option })
			if (typeof this.option === 'string') {
				return this.option
			}

			return this.option.label
		},

		colorObject() {
			return uidToColor(this.label)
		},

		color() {
			const color = this.colorObject
			return `rgb(${color.r},${color.g},${color.b})`
		},
	},

	methods: {
		deselect() {
			this.$emit('deselect', this.option)
		},
	},
}
</script>

<style lang="scss">
// for the drop-down which resides out of the scoped space
.vs__dropdown-menu .vs__dropdown-option {
	.property-select-multiple-colored-tag {
		display: flex;
		align-content: center;
		align-items: center;
		gap: var(--default-grid-baseline);
		.property-select-multiple-colored-tag__group_label {
			font-weight: bold;
			margin-left: -12px;
			font-style: italic;
		}
    .property-select-multiple-colored-tag__color-indicator {
			width: 12px;
			height: 12px;
			border-radius: 50%;
    }
  }
	&.vs__dropdown-option--selected {
		.property-select-multiple-colored-tag {
			min-height: calc(var(--default-clickable-area) - 2 * var(--vs-border-width) - var(--default-grid-baseline));
			min-width: 0;
			max-width: 100%;
			margin: calc(var(--default-grid-baseline) / 2);
			padding-block: 0;
			padding-inline: 12px 8px;
			margin-left: -12px;
			border-radius: 16px !important;
			background: var(--color-primary-element-light);
			border: none;
		}
	}
}
</style>
