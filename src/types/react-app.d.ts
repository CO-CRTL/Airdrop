declare namespace React {
  interface FunctionComponent<P = {}> {
    (props: P, context?: any): ReactElement<any, any> | null;
    defaultProps?: Partial<P>;
    displayName?: string;
  }
  
  interface ComponentClass<P = {}, S = ComponentState> extends StaticLifecycle<P, S> {
    new(props: P, context?: any): Component<P, S>;
    defaultProps?: Partial<P>;
    displayName?: string;
  }
  
  interface ComponentState {}
  
  class Component<P, S> {
    constructor(props: Readonly<P>);
    setState(state: S, callback?: () => void): void;
    forceUpdate(callback?: () => void): void;
    render(): ReactElement | null;
    props: Readonly<P>;
    state: Readonly<S>;
    context: any;
  }
  
  interface ReactElement<P = any, T extends string | JSXElementConstructor<any> = string | JSXElementConstructor<any>> {
    type: T;
    props: P;
    key: Key | null;
  }
  
  type JSXElementConstructor<P> = ((props: P) => ReactElement | null) | (new(props: P) => Component<P, any>);
  type Key = string | number;
  
  type ComponentType<P = {}> = ComponentClass<P> | FunctionComponent<P>;
} 