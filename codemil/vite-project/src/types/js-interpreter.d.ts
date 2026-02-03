declare module 'js-interpreter' {
  class Interpreter {
    constructor(code: string, initFunc?: (interpreter: Interpreter, globalObject: any) => void);
    run(): void;
    step(): boolean;
    setProperty(scope: any, name: string, value: any): void;
    createNativeFunction(func: Function): any;

    createObject(proto: any): any;
    nativeToPseudo(obj: any): any;
    readonly OBJECT: any;
  }
  export = Interpreter;
}
