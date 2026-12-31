import HADevice from './base'
import { Device as Thinq1Device } from '../thinq1/device'
import { type Connection } from '../homeassistant'
import { allowExtendedType } from '@/util/casting'
import { Metadata } from '../thinq'
import { Enum } from '@/util/enum'
import { ERRORS, SMART_COURSES } from './washer_common'
import T1Device from './t1_device'

// LG 14kg Smart Drum top-load washer (ThinQ Model ID PA0F_F, deviceType 201),
// ThinQ1 with QCA4002 module (FwVer QC_Modem_1.2.80). 25-byte status frames.
//
// Byte layout verified from live captures on a real unit (WTG143x series, AU):
//   0      status (0 = Off, 1 = Standby/On, 2 = Paused, 3 = Start/Detecting)
//   1..2   remaining time (hours, minutes)
//   3..4   initial time (hours, minutes)
//   5      native program/course code
//   6      error code
//   7      wash level/setting (numeric)
//   8      spin speed (0..5)
//   9      temperature (0..3)
//   10     rinse count/setting (numeric)
//   12..13 delay/reserve time (hours, minutes)
//   14     option1 bitflags (0x01 = child lock, 0x04 = vapour, 0x08 = soak)
//   15     option2 bitflags (0x02 = remote start, 0x40 = door lock inverted: 0 = locked)
//   19     previous status (preState)
//   20     active smart/downloaded course (0x66 = Minimize Detergent Residue)
//   21     water level (numeric, 0..9 observed)

export const STATUS = Enum.of({
    Off: 0,
    Standby: 1,
    Paused: [2, 19],
    Detecting: [3, 4],
    'Pre-wash': 5,
    Washing: 6,
    Rinsing: 7,
    Spinning: 8,
    Drying: 9,
    End: 10,
    Cooling: 11,
    'Rinse hold': 12,
    Refreshing: 14,
    'Steam softening': 15,
    Demo: 16,
    Error: 18,
})

export const COURSES = Enum.of({
    'Cotton Wash': 0x01,
    'Quiet Wash': 0x02,
    'Quick Wash': 0x03,
    Towels: 0x04,
    'Extra Rinse': 0x05,
    Duvet: 0x06,
    'Stain Care': 0x08,
    'Allergy Care': 0x09,
    'Eco Cotton': 0x0b,
    Delicates: 0x0c,
    'Download Cycle': 0x0d,
})

export const TEMPERATURES = Enum.of({
    'Not selected': 0,
    Cold: 1,
    Warm: 2,
    Hot: 3,
})

export const SPINS = Enum.of({
    'No spin': 0,
    Low: 1,
    Mid: 2,
    High: 3,
    Ultra: 4,
    'Air Dry': 5,
})

const WASH_MINUTES = [0, 3, 6, 10, 12, 14, 17, 19, 21, 23, 25]

// Option1 (byte 14) bit flags
const OPT1_CHILD_LOCK = 0x01
const OPT1_VAPOUR = 0x04
const OPT1_SOAK = 0x08

// Option2 (byte 15) bit flags
const OPT2_REMOTE_START = 0x02
const OPT2_DOOR_LOCK = 0x40

export default class Device extends T1Device {
    constructor(HA: Connection, thinq: Thinq1Device, meta: Metadata) {
        super(HA, thinq, meta)
        this.setConfig(
            allowExtendedType({
                ...HADevice.config(meta, { name: 'LG Washer' }),
                components: {
                    power: {
                        platform: 'switch',
                        unique_id: '$deviceid-power',
                        state_topic: '$this/power',
                        command_topic: '$this/power/set',
                        name: '',
                        icon: 'mdi:washing-machine',
                    },
                    start: {
                        platform: 'button',
                        unique_id: '$deviceid-start',
                        command_topic: '$this/start/set',
                        payload_press: '',
                        name: 'Start',
                        icon: 'mdi:play-circle-outline',
                    },
                    pause: {
                        platform: 'button',
                        unique_id: '$deviceid-pause',
                        command_topic: '$this/pause/set',
                        payload_press: '',
                        name: 'Pause',
                        icon: 'mdi:pause-circle-outline',
                    },
                    status: {
                        platform: 'sensor',
                        unique_id: '$deviceid-status',
                        state_topic: '$this/status',
                        name: 'Status',
                        icon: 'mdi:state-machine',
                        device_class: 'enum',
                        options: STATUS.options,
                    },
                    error: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-error',
                        state_topic: '$this/error',
                        name: 'Error',
                        icon: 'mdi:check-circle',
                        device_class: 'problem',
                        entity_category: 'diagnostic',
                    },
                    error_message: {
                        platform: 'sensor',
                        unique_id: '$deviceid-error-message',
                        state_topic: '$this/error_message',
                        name: 'Error message',
                        icon: 'mdi:alert-circle-outline',
                        device_class: 'enum',
                        entity_category: 'diagnostic',
                        options: ERRORS.options,
                    },
                    course: {
                        platform: 'sensor',
                        unique_id: '$deviceid-course',
                        state_topic: '$this/course',
                        name: 'Course',
                        icon: 'mdi:pin-outline',
                    },
                    temp: {
                        platform: 'sensor',
                        unique_id: '$deviceid-temp',
                        state_topic: '$this/temp',
                        name: 'Temperature',
                        icon: 'mdi:thermometer',
                        device_class: 'enum',
                        options: TEMPERATURES.options,
                    },
                    spin: {
                        platform: 'sensor',
                        unique_id: '$deviceid-spin',
                        state_topic: '$this/spin',
                        name: 'Spin',
                        icon: 'mdi:autorenew',
                        device_class: 'enum',
                        options: SPINS.options,
                    },
                    wash: {
                        platform: 'sensor',
                        unique_id: '$deviceid-wash',
                        state_topic: '$this/wash',
                        device_class: 'duration',
                        unit_of_measurement: 'min',
                        name: 'Wash',
                        icon: 'mdi:waves',
                    },
                    rinse: {
                        platform: 'sensor',
                        unique_id: '$deviceid-rinse',
                        state_topic: '$this/rinse',
                        name: 'Rinse',
                        icon: 'mdi:water',
                    },
                    water_level: {
                        platform: 'sensor',
                        unique_id: '$deviceid-water_level',
                        state_topic: '$this/water_level',
                        name: 'Water level',
                        icon: 'mdi:waves-arrow-up',
                    },
                    vapour: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-vapour',
                        state_topic: '$this/vapour',
                        name: 'Vapour mode',
                        icon: 'mdi:weather-fog',
                    },
                    soak: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-soak',
                        state_topic: '$this/soak',
                        name: 'Soak',
                        icon: 'mdi:water-plus-outline',
                    },
                    remote_start: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-remote_start',
                        state_topic: '$this/remote_start',
                        name: 'Remote start',
                        icon: 'mdi:play-circle-outline',
                    },
                    door_lock: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-door_lock',
                        state_topic: '$this/door_lock',
                        name: 'Door lock',
                        device_class: 'lock',
                    },
                    child_lock: {
                        platform: 'binary_sensor',
                        unique_id: '$deviceid-child_lock',
                        state_topic: '$this/child_lock',
                        name: 'Child lock',
                        icon: 'mdi:lock-outline',
                    },
                    initial_time: {
                        platform: 'sensor',
                        unique_id: '$deviceid-initial_time',
                        state_topic: '$this/initial_time',
                        device_class: 'duration',
                        unit_of_measurement: 'min',
                        name: 'Initial time',
                    },
                    remaining_time: {
                        platform: 'sensor',
                        unique_id: '$deviceid-remaining_time',
                        state_topic: '$this/remaining_time',
                        device_class: 'duration',
                        unit_of_measurement: 'min',
                        name: 'Remaining time',
                    },
                    reserve_time: {
                        platform: 'sensor',
                        unique_id: '$deviceid-reserve_time',
                        state_topic: '$this/reserve_time',
                        device_class: 'duration',
                        unit_of_measurement: 'min',
                        name: 'Delay start',
                        icon: 'mdi:timer-sand',
                    },
                },
            }),
        )
    }

    onStatus(buf: Buffer) {
        if (buf.length === 25) {
            const status = buf[0]
            const time_remain = buf[1] * 60 + buf[2]
            const time_initial = buf[3] * 60 + buf[4]
            const native_course = buf[5]
            const error = buf[6]
            const wash = buf[7]
            const spin = buf[8]
            const temp = buf[9]
            const rinse = buf[10]
            const reserve = buf[12] * 60 + buf[13]
            const option1 = buf[14]
            const option2 = buf[15]
            const smart_course = buf[20]
            const water_level = buf[21]

            const resolvedCourse =
                (native_course === 0x0d ? SMART_COURSES.map(smart_course) : undefined) ??
                COURSES.map(native_course) ??
                `Program 0x${native_course.toString(16)}`

            this.publishProperty('power', status > 0 ? 'ON' : 'OFF')
            this.publishProperty('error_message', ERRORS.map(error)) // publish message before set error state
            this.publishProperty('error', error ? 'ON' : 'OFF')
            this.publishProperty('status', STATUS.map(status))
            this.publishProperty('course', resolvedCourse)
            this.publishProperty('temp', TEMPERATURES.map(temp))
            this.publishProperty('spin', SPINS.map(spin))
            this.publishProperty('wash', WASH_MINUTES[wash] ?? wash)
            this.publishProperty('rinse', rinse)
            this.publishProperty('water_level', water_level)
            this.publishProperty('vapour', option1 & OPT1_VAPOUR ? 'ON' : 'OFF')
            this.publishProperty('soak', option1 & OPT1_SOAK ? 'ON' : 'OFF')
            this.publishProperty('remote_start', option2 & OPT2_REMOTE_START ? 'ON' : 'OFF')
            this.publishProperty('door_lock', !(option2 & OPT2_DOOR_LOCK) ? 'ON' : 'OFF') // lock class: ON = unlocked
            this.publishProperty('child_lock', option1 & OPT1_CHILD_LOCK ? 'ON' : 'OFF')
            this.publishProperty('initial_time', time_initial)
            this.publishProperty('remaining_time', time_remain)
            this.publishProperty('reserve_time', reserve)
        }
    }

    setProperty(prop: string, mqttValue: string) {
        if (prop === 'power') {
            if (mqttValue === 'ON') {
                this.sendCommand({ CmdOpt: 'Power', Value: 'On', Format: 'B64', Data: '' })
            } else if (mqttValue === 'OFF') {
                this.sendCommand({ CmdOpt: 'Power', Value: 'Off', Format: 'B64', Data: '' })
            }
        }
        if (prop === 'pause') this.sendCommand({ CmdOpt: 'Operation', Value: 'Stop', Format: 'B64', Data: '' })
        if (prop === 'start') this.sendCommand({ CmdOpt: 'Operation', Value: 'Start', Format: 'B64', Data: mqttValue })
    }
}
