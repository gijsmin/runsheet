// Template editor · Responsive states — design canvas app.
// Renders window.TE (built offline) into DesignCanvas/DCSection/DCArtboard so
// every frame is an individually exportable artboard (PNG / HTML via the ⋯ menu,
// fullscreen focus on click). Frame markup is injected as static HTML.
const TE = window.TE || { sections: [] };

function Frame({ html, cls }) {
  return (
    <div
      className={'frame ' + (cls || '')}
      style={{ width: '100%', height: '100%' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const App = () => (
  <DesignCanvas>
    {TE.sections.map((s) => (
      <DCSection key={s.id} id={s.id} title={s.title} subtitle={s.subtitle}>
        {s.artboards.map((a) => (
          <DCArtboard key={a.id} id={a.id} label={a.label} width={a.w} height={a.h}>
            <Frame html={a.html} cls={a.cls} />
          </DCArtboard>
        ))}
      </DCSection>
    ))}
  </DesignCanvas>
);

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
