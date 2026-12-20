// Generic OBD-II fault codes (SAE J2012 / ISO 15031-6). Only the generic
// codes are listed here: manufacturer codes (P1xxx, B1xxx, C1xxx, U1xxx...)
// mean different things on different makes, so the page explains their
// structure instead of guessing a description.

export interface FaultCode {
  code: string;
  description: string;
}

const raw = `
P0010|Intake camshaft position actuator circuit (bank 1)
P0011|Intake camshaft position timing over-advanced or system performance (bank 1)
P0012|Intake camshaft position timing over-retarded (bank 1)
P0013|Exhaust camshaft position actuator circuit (bank 1)
P0014|Exhaust camshaft position timing over-advanced or system performance (bank 1)
P0015|Exhaust camshaft position timing over-retarded (bank 1)
P0016|Crankshaft position / camshaft position correlation (bank 1 sensor A)
P0017|Crankshaft position / camshaft position correlation (bank 1 sensor B)
P0018|Crankshaft position / camshaft position correlation (bank 2 sensor A)
P0019|Crankshaft position / camshaft position correlation (bank 2 sensor B)
P0020|Intake camshaft position actuator circuit (bank 2)
P0021|Intake camshaft position timing over-advanced or system performance (bank 2)
P0022|Intake camshaft position timing over-retarded (bank 2)
P0030|O2 sensor heater control circuit (bank 1 sensor 1)
P0031|O2 sensor heater control circuit low (bank 1 sensor 1)
P0032|O2 sensor heater control circuit high (bank 1 sensor 1)
P0036|O2 sensor heater control circuit (bank 1 sensor 2)
P0037|O2 sensor heater control circuit low (bank 1 sensor 2)
P0038|O2 sensor heater control circuit high (bank 1 sensor 2)
P0040|O2 sensor signals swapped (bank 1 sensor 1 / bank 2 sensor 1)
P0045|Turbocharger / supercharger boost control solenoid circuit open
P0046|Turbocharger / supercharger boost control circuit range / performance
P0047|Turbocharger / supercharger boost control circuit low
P0048|Turbocharger / supercharger boost control circuit high
P0068|MAP / MAF to throttle position correlation
P0069|Manifold absolute pressure to barometric pressure correlation
P0070|Ambient air temperature sensor circuit
P0071|Ambient air temperature sensor range / performance
P0072|Ambient air temperature sensor circuit low
P0073|Ambient air temperature sensor circuit high
P0087|Fuel rail / system pressure too low
P0088|Fuel rail / system pressure too high
P0089|Fuel pressure regulator 1 performance
P0090|Fuel pressure regulator 1 control circuit
P0093|Fuel system leak detected, large leak
P0100|Mass or volume air flow (MAF) sensor A circuit
P0101|Mass or volume air flow (MAF) sensor A circuit range / performance
P0102|Mass or volume air flow (MAF) sensor A circuit low
P0103|Mass or volume air flow (MAF) sensor A circuit high
P0104|Mass or volume air flow (MAF) sensor A circuit intermittent
P0105|Manifold absolute pressure (MAP) / barometric pressure circuit
P0106|Manifold absolute pressure (MAP) / barometric pressure range / performance
P0107|Manifold absolute pressure (MAP) / barometric pressure circuit low
P0108|Manifold absolute pressure (MAP) / barometric pressure circuit high
P0110|Intake air temperature sensor 1 circuit
P0111|Intake air temperature sensor 1 range / performance
P0112|Intake air temperature sensor 1 circuit low
P0113|Intake air temperature sensor 1 circuit high
P0115|Engine coolant temperature sensor 1 circuit
P0116|Engine coolant temperature sensor 1 range / performance
P0117|Engine coolant temperature sensor 1 circuit low
P0118|Engine coolant temperature sensor 1 circuit high
P0120|Throttle / pedal position sensor A circuit
P0121|Throttle / pedal position sensor A range / performance
P0122|Throttle / pedal position sensor A circuit low
P0123|Throttle / pedal position sensor A circuit high
P0125|Insufficient coolant temperature for closed loop fuel control
P0128|Coolant thermostat (coolant temperature below thermostat regulating temperature)
P0130|O2 sensor circuit (bank 1 sensor 1)
P0131|O2 sensor circuit low voltage (bank 1 sensor 1)
P0132|O2 sensor circuit high voltage (bank 1 sensor 1)
P0133|O2 sensor circuit slow response (bank 1 sensor 1)
P0134|O2 sensor circuit no activity detected (bank 1 sensor 1)
P0135|O2 sensor heater circuit (bank 1 sensor 1)
P0136|O2 sensor circuit (bank 1 sensor 2)
P0137|O2 sensor circuit low voltage (bank 1 sensor 2)
P0138|O2 sensor circuit high voltage (bank 1 sensor 2)
P0139|O2 sensor circuit slow response (bank 1 sensor 2)
P0140|O2 sensor circuit no activity detected (bank 1 sensor 2)
P0141|O2 sensor heater circuit (bank 1 sensor 2)
P0150|O2 sensor circuit (bank 2 sensor 1)
P0151|O2 sensor circuit low voltage (bank 2 sensor 1)
P0152|O2 sensor circuit high voltage (bank 2 sensor 1)
P0153|O2 sensor circuit slow response (bank 2 sensor 1)
P0154|O2 sensor circuit no activity detected (bank 2 sensor 1)
P0155|O2 sensor heater circuit (bank 2 sensor 1)
P0156|O2 sensor circuit (bank 2 sensor 2)
P0157|O2 sensor circuit low voltage (bank 2 sensor 2)
P0158|O2 sensor circuit high voltage (bank 2 sensor 2)
P0159|O2 sensor circuit slow response (bank 2 sensor 2)
P0160|O2 sensor circuit no activity detected (bank 2 sensor 2)
P0161|O2 sensor heater circuit (bank 2 sensor 2)
P0170|Fuel trim (bank 1)
P0171|System too lean (bank 1)
P0172|System too rich (bank 1)
P0173|Fuel trim (bank 2)
P0174|System too lean (bank 2)
P0175|System too rich (bank 2)
P0180|Fuel temperature sensor A circuit
P0190|Fuel rail pressure sensor A circuit
P0191|Fuel rail pressure sensor A range / performance
P0192|Fuel rail pressure sensor A circuit low
P0193|Fuel rail pressure sensor A circuit high
P0200|Injector circuit / open
#INJ
P0217|Engine coolant over temperature condition
P0219|Engine overspeed condition
P0220|Throttle / pedal position sensor B circuit
P0221|Throttle / pedal position sensor B range / performance
P0222|Throttle / pedal position sensor B circuit low
P0223|Throttle / pedal position sensor B circuit high
P0234|Turbocharger / supercharger A overboost condition
P0235|Turbocharger / supercharger boost sensor A circuit
P0236|Turbocharger / supercharger boost sensor A range / performance
P0237|Turbocharger / supercharger boost sensor A circuit low
P0238|Turbocharger / supercharger boost sensor A circuit high
P0243|Turbocharger / supercharger wastegate solenoid A
P0251|Injection pump fuel metering control A (cam / rotor / injector)
P0299|Turbocharger / supercharger A underboost condition
P0300|Random / multiple cylinder misfire detected
#MIS
P0315|Crankshaft position system variation not learned
P0325|Knock sensor 1 circuit (bank 1 or single sensor)
P0326|Knock sensor 1 range / performance (bank 1 or single sensor)
P0327|Knock sensor 1 circuit low (bank 1 or single sensor)
P0328|Knock sensor 1 circuit high (bank 1 or single sensor)
P0335|Crankshaft position sensor A circuit
P0336|Crankshaft position sensor A range / performance
P0337|Crankshaft position sensor A circuit low
P0338|Crankshaft position sensor A circuit high
P0339|Crankshaft position sensor A circuit intermittent
P0340|Camshaft position sensor A circuit (bank 1 or single sensor)
P0341|Camshaft position sensor A range / performance (bank 1 or single sensor)
P0342|Camshaft position sensor A circuit low (bank 1 or single sensor)
P0343|Camshaft position sensor A circuit high (bank 1 or single sensor)
#COIL
P0380|Glow plug / heater circuit A
P0381|Glow plug / heater indicator circuit
P0400|Exhaust gas recirculation (EGR) flow
P0401|Exhaust gas recirculation (EGR) flow insufficient detected
P0402|Exhaust gas recirculation (EGR) flow excessive detected
P0403|Exhaust gas recirculation (EGR) control circuit
P0404|Exhaust gas recirculation (EGR) control circuit range / performance
P0405|Exhaust gas recirculation (EGR) sensor A circuit low
P0406|Exhaust gas recirculation (EGR) sensor A circuit high
P0410|Secondary air injection system
P0420|Catalyst system efficiency below threshold (bank 1)
P0421|Warm up catalyst efficiency below threshold (bank 1)
P0430|Catalyst system efficiency below threshold (bank 2)
P0440|Evaporative emission (EVAP) system
P0441|Evaporative emission (EVAP) system incorrect purge flow
P0442|Evaporative emission (EVAP) system leak detected (small leak)
P0443|Evaporative emission (EVAP) system purge control valve circuit
P0455|Evaporative emission (EVAP) system leak detected (large leak)
P0456|Evaporative emission (EVAP) system leak detected (very small leak)
P0461|Fuel level sensor A circuit range / performance
P0470|Exhaust pressure sensor A circuit
P0471|Exhaust pressure sensor A range / performance
P0472|Exhaust pressure sensor A circuit low
P0473|Exhaust pressure sensor A circuit high
P0480|Cooling fan 1 control circuit
P0489|Exhaust gas recirculation (EGR) A control circuit low
P0490|Exhaust gas recirculation (EGR) A control circuit high
P0500|Vehicle speed sensor A
P0504|Brake switch A / B correlation
P0505|Idle air control system
P0506|Idle air control system RPM lower than expected
P0507|Idle air control system RPM higher than expected
P0520|Engine oil pressure sensor / switch A circuit
P0522|Engine oil pressure sensor / switch A circuit low
P0523|Engine oil pressure sensor / switch A circuit high
P0524|Engine oil pressure too low
P0530|A/C refrigerant pressure sensor A circuit
P0544|Exhaust gas temperature sensor circuit (bank 1 sensor 1)
P0545|Exhaust gas temperature sensor circuit low (bank 1 sensor 1)
P0546|Exhaust gas temperature sensor circuit high (bank 1 sensor 1)
P0560|System voltage
P0562|System voltage low
P0563|System voltage high
P0571|Brake switch A circuit
P0600|Serial communication link
P0601|Internal control module memory checksum error
P0602|Control module programming error
P0603|Internal control module keep alive memory (KAM) error
P0604|Internal control module random access memory (RAM) error
P0605|Internal control module read only memory (ROM) error
P0606|Control module processor
P0607|Control module performance
P0610|Control module vehicle options error
P0627|Fuel pump A control circuit / open
P0641|Sensor reference voltage A circuit / open
P0651|Sensor reference voltage B circuit / open
P0670|Glow plug control module circuit
#GLOW
P0683|Glow plug control module to PCM communication circuit
P0700|Transmission control system (MIL request)
P0705|Transmission range sensor A circuit (PRNDL input)
P0715|Input / turbine speed sensor A circuit
P0720|Output speed sensor circuit
P0730|Incorrect gear ratio
P0731|Gear 1 incorrect ratio
P0732|Gear 2 incorrect ratio
P0733|Gear 3 incorrect ratio
P0734|Gear 4 incorrect ratio
P0735|Gear 5 incorrect ratio
P0736|Reverse incorrect ratio
P0740|Torque converter clutch solenoid circuit / open
P0741|Torque converter clutch solenoid circuit performance / stuck off
P0750|Shift solenoid A
P0755|Shift solenoid B
P0850|Park / neutral switch input circuit
P2002|Diesel particulate filter (DPF) efficiency below threshold (bank 1)
P2003|Diesel particulate filter (DPF) efficiency below threshold (bank 2)
P2004|Intake manifold runner control stuck open (bank 1)
P2008|Intake manifold runner control circuit / open (bank 1)
P2015|Intake manifold runner position sensor / switch circuit range / performance (bank 1)
P2031|Exhaust gas temperature sensor circuit (bank 1 sensor 2)
P2032|Exhaust gas temperature sensor circuit low (bank 1 sensor 2)
P2033|Exhaust gas temperature sensor circuit high (bank 1 sensor 2)
P203F|Reductant (AdBlue) level too low
P2047|Reductant (AdBlue) injector circuit / open (bank 1 unit 1)
P2080|Exhaust gas temperature sensor circuit range / performance (bank 1 sensor 1)
P2096|Post catalyst fuel trim system too lean (bank 1)
P2097|Post catalyst fuel trim system too rich (bank 1)
P20EE|SCR NOx catalyst efficiency below threshold (bank 1)
P2101|Throttle actuator A control motor circuit range / performance
P2106|Throttle actuator A control system, forced limited power
P2119|Throttle actuator A control throttle body range / performance
P2122|Throttle / pedal position sensor D circuit low
P2123|Throttle / pedal position sensor D circuit high
P2127|Throttle / pedal position sensor E circuit low
P2128|Throttle / pedal position sensor E circuit high
P2135|Throttle / pedal position sensor A / B voltage correlation
P2138|Throttle / pedal position sensor D / E voltage correlation
P2146|Fuel injector group A supply voltage circuit / open
P2147|Fuel injector group A supply voltage circuit low
P2148|Fuel injector group A supply voltage circuit high
P2177|System too lean off idle (bank 1)
P2187|System too lean at idle (bank 1)
P2195|O2 sensor signal biased / stuck lean (bank 1 sensor 1)
P2196|O2 sensor signal biased / stuck rich (bank 1 sensor 1)
P2200|NOx sensor circuit (bank 1 sensor 1)
P2263|Turbocharger / supercharger boost system performance
P2279|Intake air system leak
P2293|Fuel pressure regulator 2 performance
P2413|Exhaust gas recirculation (EGR) system performance
P2425|Exhaust gas recirculation (EGR) cooling valve control circuit / open
P242F|Diesel particulate filter (DPF) restriction, ash accumulation (bank 1)
P244A|Diesel particulate filter (DPF) differential pressure too low (bank 1)
P244B|Diesel particulate filter (DPF) differential pressure too high (bank 1)
P2452|Diesel particulate filter (DPF) pressure sensor A circuit
P2453|Diesel particulate filter (DPF) pressure sensor A circuit range / performance
P2454|Diesel particulate filter (DPF) pressure sensor A circuit low
P2455|Diesel particulate filter (DPF) pressure sensor A circuit high
P2457|Exhaust gas recirculation (EGR) cooling system performance
P2458|Diesel particulate filter (DPF) regeneration duration
P2459|Diesel particulate filter (DPF) regeneration frequency
P2463|Diesel particulate filter (DPF) restriction, soot accumulation (bank 1)
P2562|Turbocharger boost control position sensor A circuit
P2563|Turbocharger boost control position sensor A circuit range / performance
P2564|Turbocharger boost control position sensor A circuit low
P2565|Turbocharger boost control position sensor A circuit high
P2610|ECM / PCM internal engine off timer performance
B0001|Driver frontal stage 1 airbag deployment control
B0002|Driver frontal stage 2 airbag deployment control
B0010|Passenger frontal stage 1 airbag deployment control
B0011|Passenger frontal stage 2 airbag deployment control
C0035|Left front wheel speed sensor circuit
C0040|Right front wheel speed sensor circuit
C0045|Left rear wheel speed sensor circuit
C0050|Right rear wheel speed sensor circuit
U0001|High speed CAN communication bus
U0073|Control module communication bus A off
U0100|Lost communication with ECM / PCM A
U0101|Lost communication with TCM
U0102|Lost communication with transfer case control module
U0121|Lost communication with anti-lock brake system (ABS) control module
U0140|Lost communication with body control module
U0151|Lost communication with restraints (airbag) control module
U0155|Lost communication with instrument panel cluster (IPC) control module
U0164|Lost communication with HVAC control module
U0401|Invalid data received from ECM / PCM A
U0402|Invalid data received from TCM
U0415|Invalid data received from anti-lock brake system (ABS) control module
`;

// Series that repeat once per cylinder.
const series: Record<string, FaultCode[]> = {
  '#INJ': [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ code: `P020${n}`, description: `Injector circuit / open, cylinder ${n}` })),
  '#MIS': [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ code: `P030${n}`, description: `Cylinder ${n} misfire detected` })),
  '#COIL': ['A', 'B', 'C', 'D', 'E', 'F'].map((l, i) => ({
    code: `P035${i + 1}`,
    description: `Ignition coil ${l} primary / secondary circuit`,
  })),
  '#GLOW': [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ code: `P067${n}`, description: `Cylinder ${n} glow plug circuit` })),
};

export const FAULT_CODES: FaultCode[] = raw
  .trim()
  .split('\n')
  .flatMap((line) => {
    if (series[line]) return series[line];
    const [code, description] = line.split('|');
    return [{ code, description }];
  });

export const SYSTEMS: Record<string, { name: string; covers: string }> = {
  P: { name: 'Powertrain', covers: 'Engine, gearbox, fuel, ignition and emissions' },
  B: { name: 'Body', covers: 'Airbags, seat belts, lighting, comfort and interior' },
  C: { name: 'Chassis', covers: 'ABS, ESP, steering, suspension and brakes' },
  U: { name: 'Network', covers: 'Communication between the control modules (CAN bus)' },
};

// Third character of generic P0 codes.
const P0_AREAS: Record<string, string> = {
  '0': 'Fuel and air metering, auxiliary emission controls',
  '1': 'Fuel and air metering',
  '2': 'Fuel and air metering (injector circuit)',
  '3': 'Ignition system or misfire',
  '4': 'Auxiliary emission controls',
  '5': 'Vehicle speed, idle control and auxiliary inputs',
  '6': 'Control module and output circuits',
  '7': 'Transmission',
  '8': 'Transmission',
  '9': 'Transmission',
  A: 'Hybrid propulsion',
};

export const CODE_PATTERN = /^[PBCU][0-3][0-9A-F]{3}$/;

export interface CodeBreakdown {
  system: string;
  type: string;
  area?: string;
  manufacturer: boolean;
}

// SAE J2012 ranges: which codes are generic and which belong to the maker.
function codeType(code: string): 'generic' | 'manufacturer' | 'reserved' {
  const letter = code[0];
  const second = code[1];
  if (second === '0') return 'generic';
  if (letter === 'P') {
    if (second === '2') return 'generic';
    if (second === '3') return code[2] >= '4' ? 'generic' : 'manufacturer'; // P3400+ generic
    return 'manufacturer'; // P1
  }
  if (letter === 'U') return second === '3' ? 'generic' : 'manufacturer';
  return second === '3' ? 'reserved' : 'manufacturer'; // B and C
}

const TYPE_TEXT = {
  generic: 'Generic code: the same meaning on every make',
  manufacturer: 'Manufacturer code: the meaning depends on the make',
  reserved: 'Reserved range: not normally used',
};

/** Explains what a full code's characters mean, known or not. */
export function explainCode(code: string): CodeBreakdown | null {
  if (!CODE_PATTERN.test(code)) return null;
  const kind = codeType(code);
  return {
    system: SYSTEMS[code[0]].name,
    type: TYPE_TEXT[kind],
    area: code[0] === 'P' && code[1] === '0' ? P0_AREAS[code[2]] : undefined,
    manufacturer: kind === 'manufacturer',
  };
}
